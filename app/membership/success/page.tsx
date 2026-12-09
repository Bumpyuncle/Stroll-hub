import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/dal";
import { getStripe } from "@/lib/stripe";
import { getSiteUrl } from "@/lib/site";
import { activateMembership } from "@/lib/membership";
import { prisma } from "@/lib/prisma";
import { formatFullDate } from "@/lib/format";

export const metadata: Metadata = { title: "Payment received" };

// Stripe sends the member here after paying. We ask Stripe directly whether
// the session is really paid – the URL alone proves nothing.
export default async function MembershipSuccessPage({ searchParams }: PageProps<"/membership/success">) {
  const [user, query] = await Promise.all([requireUser(), searchParams]);
  const sessionId = typeof query.session_id === "string" ? query.session_id : null;

  let ok = false;
  if (sessionId) {
    const session = await getStripe().checkout.sessions.retrieve(sessionId);
    if (session.payment_status === "paid" && session.client_reference_id === user.id) {
      await activateMembership(
        { sessionId: session.id, userId: user.id, amount: session.amount_total ?? 0, currency: session.currency ?? "sek" },
        await getSiteUrl(),
      );
      ok = true;
    }
  }

  const fresh = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { paidUntil: true } });

  return (
    <div className="mx-auto mt-10 max-w-md text-center">
      {ok ? (
        <>
          <h1 className="text-3xl font-bold tracking-tight">Thanks for paying!</h1>
          <p className="mt-3 text-muted">
            Your membership is valid until {fresh.paidUntil ? formatFullDate(fresh.paidUntil) : "next year"}. A receipt is on
            its way to {user.email}.
          </p>
          <Link href="/rooms" className="btn-primary mt-6">
            Book a room
          </Link>
        </>
      ) : (
        <>
          <h1 className="text-3xl font-bold tracking-tight">We couldn&apos;t confirm the payment</h1>
          <p className="mt-3 text-muted">
            If money was taken, your membership will be updated within a few minutes. Otherwise, try again.
          </p>
          <Link href="/membership" className="btn-primary mt-6">
            Back to membership
          </Link>
        </>
      )}
    </div>
  );
}
