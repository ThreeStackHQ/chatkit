import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { eq, and, sql } from 'drizzle-orm'
import { getDb, workspaces, visitors, conversations, messages, operators, faqEntries } from '@chatkit/db'
import { publish } from '@/lib/redis'
import { hasBotFeature } from '@/lib/tier'

// SEC-002: Simple in-memory rate limiter — 20 messages/min per IP+apiKey combination
const rateLimitMap = new Map<string, { count: number; resetAt: number }>()
const RATE_LIMIT = 20
const RATE_WINDOW_MS = 60_000

function checkRateLimit(key: string): boolean {
  const now = Date.now()
  const entry = rateLimitMap.get(key)
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS })
    return true
  }
  if (entry.count >= RATE_LIMIT) return false
  entry.count++
  return true
}

const msgSchema = z.object({
  content: z.string().min(1).max(10000),
  visitorName: z.string().optional(),
  visitorEmail: z.string().email().optional(),
  conversationId: z.string().uuid().optional(),
  fingerprint: z.string().optional(),
})

export async function POST(req: NextRequest) {
  const apiKey = req.headers.get('x-api-key')
  if (!apiKey) {
    return NextResponse.json({ error: 'Missing API key' }, { status: 401 })
  }

  // SEC-002: Rate limiting — 20 messages/min per IP+apiKey
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  const rlKey = `${ip}:${apiKey}`
  if (!checkRateLimit(rlKey)) {
    return NextResponse.json({ error: 'Rate limit exceeded. Please wait before sending more messages.' }, { status: 429 })
  }

  const db = getDb()
  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.apiKey, apiKey))
    .limit(1)

  if (!workspace) {
    return NextResponse.json({ error: 'Invalid API key' }, { status: 401 })
  }

  const body = await req.json() as unknown
  const parsed = msgSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0]?.message ?? 'Validation error' }, { status: 400 })
  }

  const { content, visitorName, visitorEmail, conversationId: existingConvId } = parsed.data

  // Find or create visitor
  let visitorId: string
  if (visitorEmail) {
    const [existing] = await db
      .select()
      .from(visitors)
      .where(and(eq(visitors.workspaceId, workspace.id), eq(visitors.email, visitorEmail)))
      .limit(1)

    if (existing) {
      await db.update(visitors).set({ lastSeenAt: new Date() }).where(eq(visitors.id, existing.id))
      visitorId = existing.id
    } else {
      const [v] = await db
        .insert(visitors)
        .values({ workspaceId: workspace.id, email: visitorEmail, name: visitorName })
        .returning()
      visitorId = v!.id
    }
  } else {
    const [v] = await db
      .insert(visitors)
      .values({ workspaceId: workspace.id, name: visitorName })
      .returning()
    visitorId = v!.id
  }

  // Find or create conversation
  let conversationId: string
  if (existingConvId) {
    const [conv] = await db
      .select()
      .from(conversations)
      .where(and(eq(conversations.id, existingConvId), eq(conversations.workspaceId, workspace.id)))
      .limit(1)

    if (conv) {
      if (conv.status === 'closed') {
        await db.update(conversations).set({ status: 'open', updatedAt: new Date() }).where(eq(conversations.id, conv.id))
      }
      conversationId = conv.id
    } else {
      const [c] = await db
        .insert(conversations)
        .values({ workspaceId: workspace.id, visitorId })
        .returning()
      conversationId = c!.id
    }
  } else {
    const [c] = await db
      .insert(conversations)
      .values({ workspaceId: workspace.id, visitorId })
      .returning()
    conversationId = c!.id
  }

  // Insert visitor message
  const [message] = await db
    .insert(messages)
    .values({
      conversationId,
      senderType: 'visitor',
      senderId: visitorId,
      content,
    })
    .returning()

  await db
    .update(conversations)
    .set({
      updatedAt: new Date(),
      unreadCount: sql`${conversations.unreadCount} + 1`,
    })
    .where(eq(conversations.id, conversationId))

  // Publish to Redis
  const payload = { type: 'message', data: message }
  await publish(`chat:${workspace.id}`, payload)
  await publish(`conv:${conversationId}`, payload)

  // FAQ Bot: check if operator is offline AND workspace has Pro tier
  let botReply: (typeof message) | null = null
  if (workspace.operatorId) {
    const [op] = await db
      .select({ status: operators.status })
      .from(operators)
      .where(eq(operators.id, workspace.operatorId))
      .limit(1)

    if (op?.status === 'offline') {
      const hasBot = await hasBotFeature(workspace.id)
      if (hasBot) {
        const faqs = await db
          .select()
          .from(faqEntries)
          .where(eq(faqEntries.workspaceId, workspace.id))

        const lowerContent = content.toLowerCase()
        const matched = faqs.find((f) =>
          f.triggerKeywords.some((kw) => lowerContent.includes(kw.toLowerCase()))
        )

        if (matched) {
          const [bot] = await db
            .insert(messages)
            .values({
              conversationId,
              senderType: 'bot',
              senderId: null,
              content: matched.response,
            })
            .returning()

          if (bot) {
            const botPayload = { type: 'message', data: bot }
            await publish(`chat:${workspace.id}`, botPayload)
            await publish(`conv:${conversationId}`, botPayload)
            botReply = bot
          }
        }
      }
    }
  }

  return NextResponse.json({
    conversationId,
    message,
    botReply,
  }, { status: 201 })
}
