"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/dal";
import { getSiteUrl } from "@/lib/site";
import { getStripe, MEMBERSHIP_CURRENCY, MEMBERSHIP_PRICE_ORE } from "@/lib/stripe";

// Sends the member to Stripe's hosted payment page.
// Card details never touch our server – Stripe handles them.
export async function startMembershipCheckout() {
  const user = await requireUser();
  const siteUrl = await getSiteUrl();

  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    customer_email: user.email,
    client_reference_id: user.id,
    metadata: { userId: user.id },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: MEMBERSHIP_CURRENCY,
          unit_amount: MEMBERSHIP_PRICE_ORE,
          product_data: { name: "Stroll membership, 1 year" },
        },
      },
    ],
    success_url: `${siteUrl}/membership/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteUrl}/membership?cancelled=1`,
  });

  if (!session.url) throw new Error("Stripe did not return a checkout URL");
  redirect(session.url);
}
