import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { eq, and, asc } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { getDb, messages, conversations } from '@chatkit/db'
import { publish } from '@/lib/redis'

const sendSchema = z.object({
  content: z.string().min(1).max(10000),
})

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const workspaceId = session.user.workspaceId
  const db = getDb()

  const [conversation] = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.id, params.id), eq(conversations.workspaceId, workspaceId)))
    .limit(1)

  if (!conversation) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const msgs = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, params.id))
    .orderBy(asc(messages.createdAt))

  return NextResponse.json(msgs)
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const workspaceId = session.user.workspaceId
  const operatorId = session.user.id

  const body = await req.json() as unknown
  const parsed = sendSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation error' }, { status: 400 })
  }

  const db = getDb()

  const [conversation] = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.id, params.id), eq(conversations.workspaceId, workspaceId)))
    .limit(1)

  if (!conversation) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const [message] = await db
    .insert(messages)
    .values({
      conversationId: params.id,
      senderType: 'operator',
      senderId: operatorId,
      content: parsed.data.content,
    })
    .returning()

  await db
    .update(conversations)
    .set({ updatedAt: new Date() })
    .where(eq(conversations.id, params.id))

  const payload = { type: 'message', data: message }
  await publish(`chat:${workspaceId}`, payload)
  await publish(`conv:${params.id}`, payload)

  return NextResponse.json(message, { status: 201 })
}
