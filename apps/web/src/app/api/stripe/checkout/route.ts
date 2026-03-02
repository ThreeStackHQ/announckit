// POST /api/stripe/checkout — create Stripe Checkout session
// Body: { workspaceId, plan: 'starter' | 'pro' }
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import Stripe from "stripe";
import { auth } from "@/lib/auth";
import { db, workspaces } from "@/lib/db";
import { eq } from "drizzle-orm";
import {
  assertWorkspaceOwner,
  handleOwnershipError,
} from "@/lib/assert-ownership";

const PLAN_PRICES: Record<string, string | undefined> = {
  starter: process.env.STRIPE_PRICE_STARTER,
  pro: process.env.STRIPE_PRICE_PRO,
};

const CheckoutSchema = z.object({
  workspaceId: z.string().uuid(),
  plan: z.enum(["starter", "pro"]),
});

function getStripe(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is not configured");
  }
  return new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: "2023-10-16",
  });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = CheckoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 422 });
  }

  const { workspaceId, plan } = parsed.data;
  const priceId = PLAN_PRICES[plan];

  if (!priceId) {
    return NextResponse.json(
      { error: `Stripe price for plan "${plan}" is not configured` },
      { status: 500 }
    );
  }

  try {
    const ws = await assertWorkspaceOwner(workspaceId, session.user.id);
    const stripe = getStripe();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://announckit.threestack.io";

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${appUrl}/dashboard?upgrade=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/dashboard?upgrade=cancelled`,
      customer: ws.stripeCustomerId ?? undefined,
      customer_email: ws.stripeCustomerId ? undefined : session.user.email,
      metadata: {
        workspaceId,
        userId: session.user.id,
        plan,
      },
      subscription_data: {
        metadata: { workspaceId, plan },
      },
    });

    return NextResponse.json({ url: checkoutSession.url });
  } catch (err) {
    return handleOwnershipError(err);
  }
}
