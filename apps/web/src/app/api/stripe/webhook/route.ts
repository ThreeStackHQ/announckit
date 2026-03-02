export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import type Stripe from 'stripe';
import { getStripe } from '@/lib/stripe';
import { db, subscriptions } from '@announckit/db';
import type { Plan } from '@/lib/tier';

function planFromPriceId(priceId: string): Plan {
  if (priceId === process.env.STRIPE_PRICE_PRO) return 'pro';
  if (priceId === process.env.STRIPE_PRICE_STARTER) return 'starter';
  return 'free';
}

export async function POST(request: Request) {
  const body = await request.text();
  const signature = request.headers.get('stripe-signature');

  if (!signature) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
  }

  const stripe = getStripe();
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error('Stripe webhook signature error:', err);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode !== 'subscription') break;

        const userId = session.metadata?.userId;
        if (!userId) break;

        const stripeCustomerId =
          typeof session.customer === 'string'
            ? session.customer
            : (session.customer?.id ?? null);

        const stripeSubscriptionId =
          typeof session.subscription === 'string'
            ? session.subscription
            : (session.subscription?.id ?? null);

        // Fetch subscription details to get plan
        let plan: Plan = 'free';
        let periodEnd: Date | null = null;

        if (stripeSubscriptionId) {
          const sub = await stripe.subscriptions.retrieve(stripeSubscriptionId, {
            expand: ['items.data.price'],
          });
          const priceId = sub.items.data[0]?.price?.id ?? '';
          plan = planFromPriceId(priceId);
          const periodEndTs = sub.current_period_end;
          periodEnd = periodEndTs ? new Date(periodEndTs * 1000) : null;
        }

        await (db as typeof db)
          .insert(subscriptions)
          .values({
            userId,
            plan,
            stripeCustomerId,
            stripeSubscriptionId,
            status: 'active',
            currentPeriodEnd: periodEnd,
          })
          .onConflictDoUpdate({
            target: subscriptions.userId,
            set: {
              plan,
              stripeCustomerId,
              stripeSubscriptionId,
              status: 'active',
              currentPeriodEnd: periodEnd,
            },
          });

        break;
      }

      case 'customer.subscription.updated': {
        const sub = event.data.object as Stripe.Subscription;
        const customerId =
          typeof sub.customer === 'string' ? sub.customer : sub.customer.id;

        const priceId = sub.items.data[0]?.price?.id ?? '';
        const plan = planFromPriceId(priceId);
        const periodEndTs = sub.current_period_end;
        const periodEnd = periodEndTs ? new Date(periodEndTs * 1000) : null;
        const status =
          sub.status === 'active'
            ? 'active'
            : sub.status === 'past_due'
            ? 'past_due'
            : 'canceled';

        // Find subscription by stripe customer ID
        const [existing] = await (db as typeof db)
          .select()
          .from(subscriptions)
          .where(eq(subscriptions.stripeCustomerId, customerId))
          .limit(1);

        if (existing) {
          await (db as typeof db)
            .update(subscriptions)
            .set({
              plan: plan as 'free' | 'starter' | 'pro',
              status: status as 'active' | 'canceled' | 'past_due',
              currentPeriodEnd: periodEnd,
              stripeSubscriptionId: sub.id,
            })
            .where(eq(subscriptions.stripeCustomerId, customerId));
        }

        break;
      }

      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription;
        const customerId =
          typeof sub.customer === 'string' ? sub.customer : sub.customer.id;

        await (db as typeof db)
          .update(subscriptions)
          .set({
            plan: 'free',
            status: 'canceled',
            stripeSubscriptionId: null,
            currentPeriodEnd: null,
          })
          .where(eq(subscriptions.stripeCustomerId, customerId));

        break;
      }

      default:
        // Ignore unknown events
        break;
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Stripe webhook handler error:', error);
    return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 });
  }
}
