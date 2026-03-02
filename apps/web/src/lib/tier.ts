import { eq } from 'drizzle-orm'
import { getDb, subscriptions, operators } from '@chatkit/db'

export async function getUserTier(workspaceId: string): Promise<'free' | 'starter' | 'pro'> {
  const db = getDb()
  const [sub] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.workspaceId, workspaceId))
    .limit(1)

  if (!sub || sub.tier === 'free') return 'free'
  if (sub.tier === 'starter') return 'starter'
  return 'pro'
}

const SEAT_LIMITS: Record<string, number> = {
  free: 1,
  starter: 3,
  pro: Infinity,
}

export async function canAddOperator(workspaceId: string): Promise<boolean> {
  const tier = await getUserTier(workspaceId)
  const limit = SEAT_LIMITS[tier] ?? 1
  if (limit === Infinity) return true

  const db = getDb()
  const ops = await db
    .select()
    .from(operators)
    .where(eq(operators.workspaceId, workspaceId))

  return ops.length < limit
}

export async function hasBotFeature(workspaceId: string): Promise<boolean> {
  const tier = await getUserTier(workspaceId)
  return tier === 'pro'
}
