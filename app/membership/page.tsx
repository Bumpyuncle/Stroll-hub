import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/dal";
import { startMembershipCheckout } from "@/app/actions/payments";
import { formatKronor, MEMBERSHIP_PRICE_ORE } from "@/lib/stripe";
import { formatDate, formatFullDate } from "@/lib/format";

export const metadata: Metadata = { title: "Membership" };

export default async function MembershipPage({ searchParams }: PageProps<"/membership">) {
  const [user, query] = await Promise.all([requireUser(), searchParams]);
  const payments = await prisma.payment.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });

  const isPaid = user.membershipStatus === "PAID" && user.paidUntil && user.paidUntil > new Date();
  const paymentsEnabled = Boolean(process.env.STRIPE_SECRET_KEY);

  return (
    <div className="max-w-2xl space-y-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Membership</h1>
        <p className="mt-1 text-muted">
          The fee is {formatKronor(MEMBERSHIP_PRICE_ORE)} per year. Paying members can book rooms. Everyone can join events.
        </p>
      </div>

      {query.cancelled === "1" && (
        <p role="status" className="rounded-md bg-surface px-4 py-3">
          The payment was cancelled. No money was taken.
        </p>
      )}

      <section className="rounded-lg bg-surface p-6">
        {isPaid ? (
          <>
            <p className="text-lg font-semibold text-success">Your membership is paid until {formatFullDate(user.paidUntil!)}.</p>
            <p className="mt-1 text-muted">Paying again now adds one more year on top of that date.</p>
          </>
        ) : (
          <>
            <p className="text-lg font-semibold">Your membership isn&apos;t paid.</p>
            <p className="mt-1 text-muted">Pay by card. It takes a minute, and you can book rooms right after.</p>
          </>
        )}

        {paymentsEnabled ? (
          <form action={startMembershipCheckout} className="mt-5">
            <button type="submit" className={isPaid ? "btn-secondary" : "btn-primary"}>
              {isPaid ? "Add another year" : `Pay ${formatKronor(MEMBERSHIP_PRICE_ORE)} by card`}
            </button>
            <p className="mt-2 text-sm text-muted">You pay on Stripe&apos;s secure page. We never see your card details.</p>
          </form>
        ) : (
          <p className="mt-5 text-sm text-muted">Card payments aren&apos;t set up yet. Pay a board member instead.</p>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">Your payments</h2>
        {payments.length === 0 ? (
          <p className="text-muted">No card payments yet.</p>
        ) : (
          <ul className="divide-y divide-border border-y border-border">
            {payments.map((p) => (
              <li key={p.id} className="flex justify-between py-3">
                <span>{formatDate(p.createdAt)}</span>
                <span className="font-semibold">{formatKronor(p.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Link href="/dashboard" className="text-[15px] text-muted hover:text-text hover:underline">
        Back to my page
      </Link>
    </div>
  );
}
