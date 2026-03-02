import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { eq, and } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { getDb, conversations, visitors } from '@chatkit/db'

const createSchema = z.object({
  visitorEmail: z.string().email().optional(),
  visitorName: z.string().optional(),
  fingerprint: z.string().optional(),
})

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const workspaceId = session.user.workspaceId
  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')
  const unreadOnly = searchParams.get('unread') === 'true'

  const db = getDb()

  const conditions = [eq(conversations.workspaceId, workspaceId)]
  if (status === 'open' || status === 'closed' || status === 'snoozed') {
    conditions.push(eq(conversations.status, status))
  }

  const rows = await db
    .select()
    .from(conversations)
    .where(and(...conditions))
    .orderBy(conversations.updatedAt)

  const filtered = unreadOnly ? rows.filter((c) => c.unreadCount > 0) : rows
  return NextResponse.json(filtered)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const workspaceId = session.user.workspaceId
  const body = await req.json() as unknown
  const parsed = createSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation error' }, { status: 400 })
  }

  const db = getDb()
  const { visitorEmail, visitorName } = parsed.data

  // Find or create visitor
  let visitorId: string

  if (visitorEmail) {
    const [existing] = await db
      .select()
      .from(visitors)
      .where(and(eq(visitors.workspaceId, workspaceId), eq(visitors.email, visitorEmail)))
      .limit(1)

    if (existing) {
      visitorId = existing.id
    } else {
      const [newVisitor] = await db
        .insert(visitors)
        .values({ workspaceId, email: visitorEmail, name: visitorName })
        .returning()
      visitorId = newVisitor!.id
    }
  } else {
    const [newVisitor] = await db
      .insert(visitors)
      .values({ workspaceId, name: visitorName })
      .returning()
    visitorId = newVisitor!.id
  }

  const [conversation] = await db
    .insert(conversations)
    .values({ workspaceId, visitorId })
    .returning()

  return NextResponse.json(conversation, { status: 201 })
}
