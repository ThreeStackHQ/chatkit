import { NextRequest, NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { getDb, workspaces, operators } from '@chatkit/db'

export async function GET(req: NextRequest) {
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

  // Get operator status
  let operatorStatus: string = 'offline'
  if (workspace.operatorId) {
    const [op] = await db
      .select({ status: operators.status })
      .from(operators)
      .where(eq(operators.id, workspace.operatorId))
      .limit(1)
    if (op) operatorStatus = op.status
  }

  return NextResponse.json({
    welcomeMessage: workspace.welcomeMessage,
    offlineMessage: workspace.offlineMessage,
    widgetColor: workspace.widgetColor,
    operatorStatus,
  })
}
