import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/dal";
import { formatDate, formatFullDate, formatTimeRange } from "@/lib/format";

export const metadata: Metadata = { title: "My page" };

export default async function DashboardPage() {
  const user = await requireUser();
  const now = new Date();

  const [bookings, registrations] = await Promise.all([
    prisma.booking.findMany({
      where: { userId: user.id, endTime: { gte: now } },
      orderBy: { startTime: "asc" },
      include: { room: true },
      take: 5,
    }),
    prisma.eventRegistration.findMany({
      where: { userId: user.id, event: { endTime: { gte: now } } },
      orderBy: { event: { startTime: "asc" } },
      include: { event: true },
      take: 5,
    }),
  ]);

  const isPaid = user.membershipStatus === "PAID";

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Hi {user.name.split(" ")[0]}</h1>
        <p
          className={`mt-3 inline-block rounded-md px-3 py-2 text-[15px] ${
            isPaid ? "bg-success/10 text-success" : "bg-warning/10 text-warning"
          }`}
        >
          {isPaid && user.paidUntil
            ? `Membership paid until ${formatFullDate(user.paidUntil)}.`
            : "Membership not paid. Pay the fee to start booking rooms."}
        </p>
        <Link href="/membership" className="ml-3 font-semibold text-primary hover:underline">
          {isPaid ? "Membership and receipts" : "Pay membership"}
        </Link>
      </div>

      <div className="grid gap-10 md:grid-cols-2">
        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-xl font-bold">Your bookings</h2>
            <Link href="/bookings" className="font-semibold text-primary hover:underline">
              Manage bookings
            </Link>
          </div>
          {bookings.length === 0 ? (
            <p className="text-muted">You have no upcoming bookings.</p>
          ) : (
            <ul className="divide-y divide-border border-y border-border">
              {bookings.map((b) => (
                <li key={b.id} className="py-3">
                  <p className="font-semibold">{b.room.name}</p>
                  <p className="text-sm text-muted">
                    {formatDate(b.startTime)} {formatTimeRange(b.startTime, b.endTime)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-xl font-bold">Your events</h2>
            <Link href="/events" className="font-semibold text-primary hover:underline">
              Find events
            </Link>
          </div>
          {registrations.length === 0 ? (
            <p className="text-muted">You haven&apos;t signed up for any events.</p>
          ) : (
            <ul className="divide-y divide-border border-y border-border">
              {registrations.map((r) => (
                <li key={r.eventId} className="py-3">
                  <Link href={`/events/${r.eventId}`} className="font-semibold hover:underline">
                    {r.event.title}
                  </Link>
                  <p className="text-sm text-muted">
                    {formatDate(r.event.startTime)} {formatTimeRange(r.event.startTime, r.event.endTime)}
                    {r.status === "WAITLISTED" && <span className="text-warning">, on waitlist</span>}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section>
        <h2 className="mb-3 text-xl font-bold">Account</h2>
        <dl className="grid max-w-xl grid-cols-[8rem_1fr] gap-y-2 text-[15px]">
          <dt className="text-muted">Name</dt>
          <dd>{user.name}</dd>
          <dt className="text-muted">Email</dt>
          <dd>{user.email}</dd>
          <dt className="text-muted">Role</dt>
          <dd>{user.role === "ADMIN" ? "Admin" : "Member"}</dd>
          <dt className="text-muted">Member since</dt>
          <dd>{formatDate(user.createdAt)}</dd>
        </dl>
        <Link href="/profile" className="btn-secondary mt-4">
          Edit profile
        </Link>
      </section>
    </div>
  );
}
