import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { getDb, operators } from '@chatkit/db'

const statusSchema = z.object({
  status: z.enum(['online', 'offline', 'away']),
})

export async function GET() {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const db = getDb()
  const [operator] = await db
    .select({ id: operators.id, status: operators.status, lastSeenAt: operators.lastSeenAt })
    .from(operators)
    .where(eq(operators.id, session.user.id))
    .limit(1)

  if (!operator) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  return NextResponse.json(operator)
}

export async function PATCH(req: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json() as unknown
  const parsed = statusSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation error' }, { status: 400 })
  }

  const db = getDb()
  const [updated] = await db
    .update(operators)
    .set({ status: parsed.data.status, lastSeenAt: new Date(), updatedAt: new Date() })
    .where(eq(operators.id, session.user.id))
    .returning({ id: operators.id, status: operators.status })

  return NextResponse.json(updated)
}
