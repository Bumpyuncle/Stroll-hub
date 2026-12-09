import "server-only";
import { headers } from "next/headers";

// The site's public address, e.g. https://stroll-hub.vercel.app
// Used for Stripe return links and links in emails.
export async function getSiteUrl() {
  if (process.env.APP_URL) return process.env.APP_URL;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
