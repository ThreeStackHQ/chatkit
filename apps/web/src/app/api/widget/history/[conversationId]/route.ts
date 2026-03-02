import { NextRequest, NextResponse } from 'next/server'
import { eq, and, asc } from 'drizzle-orm'
import { getDb, messages, conversations, workspaces } from '@chatkit/db'

export async function GET(
  req: NextRequest,
  { params }: { params: { conversationId: string } }
) {
  const apiKey = req.headers.get('x-api-key')
  if (!apiKey) {
    return NextResponse.json({ error: 'Missing API key' }, { status: 401 })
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

  const [conversation] = await db
    .select()
    .from(conversations)
    .where(
      and(
        eq(conversations.id, params.conversationId),
        eq(conversations.workspaceId, workspace.id)
      )
    )
    .limit(1)

  if (!conversation) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const msgs = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, params.conversationId))
    .orderBy(asc(messages.createdAt))

  return NextResponse.json(msgs)
}
