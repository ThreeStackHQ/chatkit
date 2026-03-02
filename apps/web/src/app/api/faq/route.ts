import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { eq, and } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { getDb, faqEntries } from '@chatkit/db'
import { hasBotFeature } from '@/lib/tier'

const createSchema = z.object({
  triggerKeywords: z.array(z.string().min(1)).min(1),
  response: z.string().min(1).max(5000),
})

export async function GET() {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const workspaceId = session.user.workspaceId
  if (!workspaceId) return NextResponse.json({ error: 'No workspace' }, { status: 400 })

  const hasBot = await hasBotFeature(workspaceId)
  if (!hasBot) return NextResponse.json({ error: 'Pro tier required' }, { status: 403 })

  const db = getDb()
  const faqs = await db.select().from(faqEntries).where(eq(faqEntries.workspaceId, workspaceId))

  return NextResponse.json(faqs)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const workspaceId = session.user.workspaceId
  if (!workspaceId) return NextResponse.json({ error: 'No workspace' }, { status: 400 })

  const hasBot = await hasBotFeature(workspaceId)
  if (!hasBot) return NextResponse.json({ error: 'Pro tier required' }, { status: 403 })

  const body = await req.json() as unknown
  const parsed = createSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Validation error' }, { status: 400 })

  const db = getDb()
  const [entry] = await db
    .insert(faqEntries)
    .values({ workspaceId, ...parsed.data })
    .returning()

  return NextResponse.json(entry, { status: 201 })
}

export async function DELETE(req: NextRequest) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const workspaceId = session.user.workspaceId
  if (!workspaceId) return NextResponse.json({ error: 'No workspace' }, { status: 400 })

  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

  const db = getDb()
  await db
    .delete(faqEntries)
    .where(and(eq(faqEntries.id, id), eq(faqEntries.workspaceId, workspaceId)))

  return NextResponse.json({ success: true })
}
