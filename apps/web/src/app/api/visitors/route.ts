import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { getDb, visitors } from '@chatkit/db'
import { eq } from 'drizzle-orm'

export async function GET() {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const db = getDb()
  const rows = await db
    .select()
    .from(visitors)
    .where(eq(visitors.workspaceId, session.user.workspaceId))
    .orderBy(visitors.lastSeenAt)
  return NextResponse.json(rows)
}
