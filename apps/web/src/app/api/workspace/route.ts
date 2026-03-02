import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { getDb, workspaces, subscriptions } from '@chatkit/db'
import { eq } from 'drizzle-orm'

export async function GET() {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const db = getDb()
  const [ws] = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.operatorId, session.user.id))
    .limit(1)
  const [sub] = ws
    ? await db.select().from(subscriptions).where(eq(subscriptions.workspaceId, ws.id)).limit(1)
    : [null]
  return NextResponse.json({ ...ws, subscription: sub })
}

export async function PATCH(req: NextRequest) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  const db = getDb()
  const [ws] = await db
    .update(workspaces)
    .set({
      widgetColor: body.widgetColor,
      welcomeMessage: body.welcomeMessage,
      offlineMessage: body.offlineMessage,
      updatedAt: new Date(),
    })
    .where(eq(workspaces.id, session.user.workspaceId))
    .returning()
  return NextResponse.json(ws)
}
