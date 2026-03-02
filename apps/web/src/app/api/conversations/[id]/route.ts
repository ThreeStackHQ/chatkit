import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { eq, and } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { getDb, conversations } from '@chatkit/db'
import type { NewConversation } from '@chatkit/db'

const patchSchema = z.object({
  status: z.enum(['open', 'closed', 'snoozed']).optional(),
  tags: z.array(z.string()).optional(),
  unreadCount: z.number().min(0).optional(),
})

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const workspaceId = session.user.workspaceId
  const body = await req.json() as unknown
  const parsed = patchSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation error' }, { status: 400 })
  }

  const db = getDb()
  const updates: Partial<NewConversation> & { updatedAt: Date } = { updatedAt: new Date() }

  if (parsed.data.status !== undefined) updates.status = parsed.data.status
  if (parsed.data.tags !== undefined) updates.tags = parsed.data.tags
  if (parsed.data.unreadCount !== undefined) updates.unreadCount = parsed.data.unreadCount

  const [updated] = await db
    .update(conversations)
    .set(updates)
    .where(and(eq(conversations.id, params.id), eq(conversations.workspaceId, workspaceId)))
    .returning()

  if (!updated) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  return NextResponse.json(updated)
}
