import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { eq } from 'drizzle-orm'
import { getStripe } from '@/lib/stripe'
import { getDb, subscriptions } from '@chatkit/db'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')!

  const stripe = getStripe()
  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Webhook error'
    return NextResponse.json({ error: msg }, { status: 400 })
  }

  const db = getDb()

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session
      const workspaceId = session.metadata?.workspaceId
      if (!workspaceId) break

      const stripeSubId = session.subscription as string
      const stripeCustomerId = session.customer as string

      const stripeSub = await stripe.subscriptions.retrieve(stripeSubId)
      const priceId = stripeSub.items.data[0]?.price.id

      let tier: 'starter' | 'pro' = 'starter'
      if (priceId === process.env.STRIPE_PRICE_PRO) tier = 'pro'

      const currentPeriodEnd = new Date(stripeSub.current_period_end * 1000)

      await db
        .insert(subscriptions)
        .values({
          workspaceId,
          tier,
          status: 'active',
          stripeCustomerId,
          stripeSubscriptionId: stripeSubId,
          currentPeriodEnd,
        })
        .onConflictDoUpdate({
          target: subscriptions.workspaceId,
          set: {
            tier,
            status: 'active',
            stripeCustomerId,
            stripeSubscriptionId: stripeSubId,
            currentPeriodEnd,
            updatedAt: new Date(),
          },
        })
      break
    }

    case 'customer.subscription.updated': {
      const sub = event.data.object as Stripe.Subscription
      const workspaceId = sub.metadata?.workspaceId
      if (!workspaceId) break

      const priceId = sub.items.data[0]?.price.id
      let tier: 'free' | 'starter' | 'pro' = 'free'
      if (priceId === process.env.STRIPE_PRICE_STARTER) tier = 'starter'
      if (priceId === process.env.STRIPE_PRICE_PRO) tier = 'pro'

      await db
        .update(subscriptions)
        .set({
          tier,
          status: sub.status,
          currentPeriodEnd: new Date(sub.current_period_end * 1000),
          updatedAt: new Date(),
        })
        .where(eq(subscriptions.workspaceId, workspaceId))
      break
    }

    case 'customer.subscription.deleted': {
      const sub = event.data.object as Stripe.Subscription
      const workspaceId = sub.metadata?.workspaceId
      if (!workspaceId) break

      await db
        .update(subscriptions)
        .set({ tier: 'free', status: 'canceled', updatedAt: new Date() })
        .where(eq(subscriptions.workspaceId, workspaceId))
      break
    }

    default:
      break
  }

  return NextResponse.json({ received: true })
}
