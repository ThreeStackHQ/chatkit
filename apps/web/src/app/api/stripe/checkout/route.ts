import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { getStripe } from '@/lib/stripe'
import { getDb, subscriptions } from '@chatkit/db'

const schema = z.object({
  tier: z.enum(['starter', 'pro']),
})

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const workspaceId = session.user.workspaceId
  const body = await req.json() as unknown
  const parsed = schema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation error' }, { status: 400 })
  }

  const priceId =
    parsed.data.tier === 'starter'
      ? process.env.STRIPE_PRICE_STARTER!
      : process.env.STRIPE_PRICE_PRO!

  const stripe = getStripe()
  const db = getDb()

  const [sub] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.workspaceId, workspaceId))
    .limit(1)

  let customerId: string | undefined = sub?.stripeCustomerId ?? undefined

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: session.user.email ?? undefined,
      metadata: { workspaceId },
    })
    customerId = customer.id
  }

  const checkoutSession = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: 'subscription',
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?payment=success`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?payment=cancel`,
    metadata: { workspaceId },
    // BUG-001 fix: propagate workspaceId to subscription metadata so
    // customer.subscription.updated/deleted webhook events can find it
    subscription_data: {
      metadata: { workspaceId },
    },
  })

  return NextResponse.json({ url: checkoutSession.url })
}
