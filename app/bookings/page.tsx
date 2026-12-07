import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/dal";
import { cancelBooking } from "@/app/actions/bookings";
import { roomTypeInfo } from "@/lib/rooms";
import { formatDate, formatTimeRange } from "@/lib/format";

export const metadata: Metadata = { title: "My bookings" };

export default async function MyBookingsPage() {
  const user = await requireUser();
  const now = new Date();

  const [upcoming, past] = await Promise.all([
    prisma.booking.findMany({
      where: { userId: user.id, endTime: { gte: now } },
      orderBy: { startTime: "asc" },
      include: { room: true },
    }),
    prisma.booking.findMany({
      where: { userId: user.id, endTime: { lt: now } },
      orderBy: { startTime: "desc" },
      include: { room: true },
      take: 10,
    }),
  ]);

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">My bookings</h1>
        <Link href="/rooms" className="btn-primary">
          Book a room
        </Link>
      </div>

      <section>
        <h2 className="mb-3 text-xl font-bold">Upcoming</h2>
        {upcoming.length === 0 ? (
          <p className="text-muted">You have no upcoming bookings.</p>
        ) : (
          <ul className="divide-y divide-border border-y border-border">
            {upcoming.map((b) => (
              <li key={b.id} className="flex items-center gap-4 py-4">
                <span aria-hidden className={`h-3 w-3 shrink-0 rounded-sm ${roomTypeInfo[b.room.type].bg}`} />
                <div className="min-w-0 flex-1">
                  <Link href={`/rooms/${b.roomId}`} className="font-semibold hover:underline">
                    {b.room.name}
                  </Link>
                  <p className="text-sm text-muted">
                    {formatDate(b.startTime)} {formatTimeRange(b.startTime, b.endTime)}
                    {b.note ? `, ${b.note}` : ""}
                  </p>
                </div>
                <form action={cancelBooking.bind(null, b.id)}>
                  <button type="submit" className="btn-danger">
                    Cancel
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      {past.length > 0 && (
        <section>
          <h2 className="mb-3 text-xl font-bold">Earlier</h2>
          <ul className="divide-y divide-border border-y border-border text-muted">
            {past.map((b) => (
              <li key={b.id} className="py-3">
                {b.room.name}, {formatDate(b.startTime)} {formatTimeRange(b.startTime, b.endTime)}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
