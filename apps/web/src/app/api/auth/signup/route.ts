import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { getDb, workspaces, operators } from '@chatkit/db'

const signupSchema = z.object({
  name: z.string().min(2).max(100),
  workspaceName: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as unknown
    const parsed = signupSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? 'Validation error' },
        { status: 400 }
      )
    }

    const { name, workspaceName, email, password } = parsed.data
    const db = getDb()

    const passwordHash = await bcrypt.hash(password, 12)

    // Create workspace first (without operatorId for now)
    const [workspace] = await db
      .insert(workspaces)
      .values({ name: workspaceName })
      .returning()

    if (!workspace) {
      return NextResponse.json({ error: 'Failed to create workspace' }, { status: 500 })
    }

    // Create operator
    const [operator] = await db
      .insert(operators)
      .values({
        workspaceId: workspace.id,
        email,
        passwordHash,
        name,
        status: 'offline',
      })
      .returning()

    if (!operator) {
      return NextResponse.json({ error: 'Failed to create operator' }, { status: 500 })
    }

    // Update workspace with operatorId
    await db
      .update(workspaces)
      .set({ operatorId: operator.id })
      .where(eq(workspaces.id, workspace.id))

    return NextResponse.json({ success: true, workspaceId: workspace.id }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
