import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { eq, and } from 'drizzle-orm'
import { Resend } from 'resend'
import { getDb, workspaces, visitors, conversations, messages, operators } from '@chatkit/db'

// SEC-002: Rate limit offline-email — 5 emails/min per IP to prevent email spam
const rateLimitMap = new Map<string, { count: number; resetAt: number }>()
const RATE_LIMIT = 5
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

const schema = z.object({
  visitorName: z.string().min(1),
  visitorEmail: z.string().email(),
  messageContent: z.string().min(1).max(10000),
  conversationId: z.string().uuid().optional(),
})

export async function POST(req: NextRequest) {
  const apiKey = req.headers.get('x-api-key')
  if (!apiKey) {
    return NextResponse.json({ error: 'Missing API key' }, { status: 401 })
  }

  // SEC-002: Rate limiting — 5 offline emails/min per IP
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  if (!checkRateLimit(ip)) {
    return NextResponse.json({ error: 'Rate limit exceeded.' }, { status: 429 })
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
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation error' }, { status: 400 })
  }

  const { visitorName, visitorEmail, messageContent, conversationId: existingConvId } = parsed.data

  // Find or create visitor
  const [existingVisitor] = await db
    .select()
    .from(visitors)
    .where(and(eq(visitors.workspaceId, workspace.id), eq(visitors.email, visitorEmail)))
    .limit(1)

  let visitorId: string
  if (existingVisitor) {
    visitorId = existingVisitor.id
  } else {
    const [v] = await db
      .insert(visitors)
      .values({ workspaceId: workspace.id, email: visitorEmail, name: visitorName })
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

    conversationId = conv ? conv.id : (await db.insert(conversations).values({ workspaceId: workspace.id, visitorId }).returning())[0]!.id
  } else {
    const [c] = await db
      .insert(conversations)
      .values({ workspaceId: workspace.id, visitorId })
      .returning()
    conversationId = c!.id
  }

  // Insert message
  await db.insert(messages).values({
    conversationId,
    senderType: 'visitor',
    senderId: visitorId,
    content: messageContent,
  })

  // Get operator email
  let operatorEmail = 'support@chatkit.threestack.io'
  if (workspace.operatorId) {
    const [op] = await db
      .select({ email: operators.email })
      .from(operators)
      .where(eq(operators.id, workspace.operatorId))
      .limit(1)
    if (op) operatorEmail = op.email
  }

  // Send email via Resend
  try {
    const resend = new Resend(process.env.RESEND_API_KEY)
    const siteHost = req.headers.get('origin') ?? workspace.name

    await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL ?? 'chat@chatkit.threestack.io',
      to: operatorEmail,
      subject: `New chat from ${visitorName} on ${siteHost}`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; background: #1a1a2e; color: #e5e7eb; padding: 2rem; border-radius: 12px;">
          <h2 style="color: #818cf8; margin-bottom: 1rem;">New offline message</h2>
          <p><strong>From:</strong> ${escapeHtml(visitorName)} &lt;${escapeHtml(visitorEmail)}&gt;</p>
          <p><strong>Site:</strong> ${escapeHtml(siteHost)}</p>
          <div style="background: #0f0f1a; padding: 1rem; border-radius: 8px; margin: 1rem 0; border-left: 3px solid #4f46e5;">
            <p style="margin: 0;">${escapeHtml(messageContent)}</p>
          </div>
          <p style="color: #9ca3af; font-size: 0.875rem;">Reply directly to this email or log in to <a href="https://chatkit.threestack.io/dashboard" style="color: #818cf8;">ChatKit</a> to respond.</p>
        </div>
      `,
    })
  } catch (emailErr) {
    console.error('Failed to send offline email:', emailErr)
    // Don't fail the request if email fails
  }

  return NextResponse.json({ success: true, conversationId })
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}
