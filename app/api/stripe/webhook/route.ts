// Stripe calls this after a payment, even if the member closes the browser
// before reaching the success page. The signature check makes sure the
// request really comes from Stripe.
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { activateMembership } from "@/lib/membership";

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) {
    return Response.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    // The raw body is needed: the signature is calculated on the exact bytes.
    event = getStripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return Response.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const userId = session.metadata?.userId;
    if (session.payment_status === "paid" && userId) {
      const siteUrl = new URL(request.url).origin;
      await activateMembership(
        { sessionId: session.id, userId, amount: session.amount_total ?? 0, currency: session.currency ?? "sek" },
        siteUrl,
      );
    }
  }

  return Response.json({ received: true });
}
