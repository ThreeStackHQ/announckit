// POST /api/stripe/webhook — Stripe webhook handler
// CRITICAL: Stripe signature is verified before processing any event.
// Next.js note: rawBody must be read before any JSON parsing.
import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { db, workspaces } from "@/lib/db";
import { eq } from "drizzle-orm";

// Note: Next.js App Router exposes the raw body via req.text() automatically.
// No special config needed to disable body parsing (that was Pages Router syntax).

function getStripe(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is not configured");
  }
  return new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: "2023-10-16",
  });
}

export async function POST(req: NextRequest) {
  if (!process.env.STRIPE_WEBHOOK_SECRET) {
    console.error("STRIPE_WEBHOOK_SECRET is not configured");
    return NextResponse.json(
      { error: "Webhook not configured" },
      { status: 500 }
    );
  }

  // Read raw body — required for Stripe signature verification
  const rawBody = await req.text();
  const signature = req.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing stripe-signature header" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    const stripe = getStripe();
    // ✅ SEC: Verify webhook signature — prevents spoofed events
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error("Stripe webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    await handleEvent(event);
  } catch (err) {
    console.error("Stripe webhook handler error:", err);
    // Return 200 to prevent Stripe from retrying (log internally)
    return NextResponse.json({ received: true, error: "Handler error" });
  }

  return NextResponse.json({ received: true });
}

async function handleEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const workspaceId = session.metadata?.workspaceId;
      const plan = session.metadata?.plan as "starter" | "pro" | undefined;

      if (!workspaceId || !plan) break;

      const tier = plan === "pro" ? "pro" : "starter";

      await db
        .update(workspaces)
        .set({
          tier,
          stripeCustomerId: session.customer as string,
          stripeSubscriptionId: session.subscription as string,
          updatedAt: new Date(),
        })
        .where(eq(workspaces.id, workspaceId));

      console.info(`Workspace ${workspaceId} upgraded to ${tier}`);
      break;
    }

    case "customer.subscription.updated": {
      const sub = event.data.object as Stripe.Subscription;
      const workspaceId = sub.metadata?.workspaceId;
      if (!workspaceId) break;

      const status = sub.status;
      if (status === "active" || status === "trialing") {
        // Subscription still active — keep tier as-is
      } else {
        // Subscription cancelled / unpaid — downgrade to free
        await db
          .update(workspaces)
          .set({ tier: "free", updatedAt: new Date() })
          .where(eq(workspaces.id, workspaceId));
        console.info(`Workspace ${workspaceId} downgraded to free (status: ${status})`);
      }
      break;
    }

    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      const workspaceId = sub.metadata?.workspaceId;
      if (!workspaceId) break;

      await db
        .update(workspaces)
        .set({
          tier: "free",
          stripeSubscriptionId: null,
          updatedAt: new Date(),
        })
        .where(eq(workspaces.id, workspaceId));

      console.info(`Workspace ${workspaceId} downgraded to free (subscription deleted)`);
      break;
    }

    default:
      // Unhandled event types are silently ignored
      break;
  }
}
