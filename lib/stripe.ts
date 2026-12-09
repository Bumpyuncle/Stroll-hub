import "server-only";
import Stripe from "stripe";

// Membership fee: 300 kr per year. Stripe counts in the smallest unit (öre).
export const MEMBERSHIP_PRICE_ORE = 30000;
export const MEMBERSHIP_CURRENCY = "sek";

let client: Stripe | null = null;

export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  client ??= new Stripe(key);
  return client;
}

export function formatKronor(ore: number) {
  return `${(ore / 100).toLocaleString("sv-SE")} kr`;
}
