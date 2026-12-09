import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { roomTypeInfo } from "@/lib/rooms";
import { formatDate, formatTimeRange } from "@/lib/format";
import { cancelBooking } from "@/app/actions/bookings";
import { formatKronor } from "@/lib/stripe";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminOverviewPage() {
  const now = new Date();
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const weekAhead = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const yearStart = new Date(now.getFullYear(), 0, 1);
  const [members, paid, admins, upcomingBookings, upcomingEvents, rooms, recentBookings, unpaidList, income] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { membershipStatus: "PAID" } }),
    prisma.user.count({ where: { role: "ADMIN" } }),
    prisma.booking.findMany({
      where: { startTime: { gte: now, lt: weekAhead } },
      orderBy: { startTime: "asc" },
      include: { room: true, user: { select: { name: true } } },
      take: 8,
    }),
    prisma.event.count({ where: { startTime: { gte: now } } }),
    prisma.room.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    prisma.booking.findMany({
      where: { startTime: { gte: monthAgo } },
      select: { roomId: true, startTime: true, endTime: true },
    }),
    prisma.user.findMany({
      where: { membershipStatus: "UNPAID" },
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, email: true },
      take: 5,
    }),
    prisma.payment.aggregate({ where: { createdAt: { gte: yearStart } }, _sum: { amount: true }, _count: true }),
  ]);

  // Booked hours per room over the last 30 days (plus anything booked ahead).
  const hoursByRoom = new Map<string, number>();
  for (const b of recentBookings) {
    const hours = (b.endTime.getTime() - b.startTime.getTime()) / 3_600_000;
    hoursByRoom.set(b.roomId, (hoursByRoom.get(b.roomId) ?? 0) + hours);
  }
  const maxHours = Math.max(1, ...hoursByRoom.values());

  return (
    <div className="grid gap-12 lg:grid-cols-2">
      <section>
        <h2 className="mb-3 text-xl font-bold">Membership</h2>
        <dl className="grid grid-cols-[1fr_auto] gap-y-2 border-y border-border py-3 text-[15px]">
          <dt className="text-muted">Members</dt>
          <dd className="font-semibold">{members}</dd>
          <dt className="text-muted">Paid</dt>
          <dd className="font-semibold">{paid}</dd>
          <dt className="text-muted">Not paid</dt>
          <dd className="font-semibold">{members - paid}</dd>
          <dt className="text-muted">Admins</dt>
          <dd className="font-semibold">{admins}</dd>
          <dt className="text-muted">Card payments this year</dt>
          <dd className="font-semibold">
            {income._count} ({formatKronor(income._sum.amount ?? 0)})
          </dd>
          <dt className="text-muted">Upcoming events</dt>
          <dd className="font-semibold">{upcomingEvents}</dd>
        </dl>

        {unpaidList.length > 0 && (
          <div className="mt-6">
            <h3 className="mb-2 font-semibold">Waiting for payment</h3>
            <ul className="space-y-1 text-[15px]">
              {unpaidList.map((u) => (
                <li key={u.id}>
                  {u.name} <span className="text-muted">({u.email})</span>
                </li>
              ))}
            </ul>
            <Link href="/admin/members?status=UNPAID" className="mt-2 inline-block font-semibold text-primary hover:underline">
              Manage payments
            </Link>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-1 text-xl font-bold">Room use</h2>
        <p className="mb-4 text-sm text-muted">Booked hours from the last 30 days and ahead.</p>
        <ul className="space-y-3">
          {rooms.map((room) => {
            const hours = hoursByRoom.get(room.id) ?? 0;
            return (
              <li key={room.id}>
                <div className="flex justify-between text-[15px]">
                  <span>{room.name}</span>
                  <span className="text-muted">{hours} h</span>
                </div>
                <div className="mt-1 h-2 rounded-sm bg-surface">
                  <div
                    className={`h-2 rounded-sm ${roomTypeInfo[room.type].bg}`}
                    style={{ width: `${(hours / maxHours) * 100}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="lg:col-span-2">
        <h2 className="mb-3 text-xl font-bold">Bookings the next 7 days</h2>
        {upcomingBookings.length === 0 ? (
          <p className="text-muted">No bookings the next 7 days.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[15px]">
              <thead className="border-b border-border text-sm text-muted">
                <tr>
                  <th className="py-2 pr-4 font-semibold">When</th>
                  <th className="py-2 pr-4 font-semibold">Room</th>
                  <th className="py-2 pr-4 font-semibold">Member</th>
                  <th className="py-2 pr-4 font-semibold">Note</th>
                  <th className="py-2 font-semibold">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {upcomingBookings.map((b) => (
                  <tr key={b.id}>
                    <td className="whitespace-nowrap py-2 pr-4">
                      {formatDate(b.startTime)} {formatTimeRange(b.startTime, b.endTime)}
                    </td>
                    <td className="py-2 pr-4">{b.room.name}</td>
                    <td className="py-2 pr-4">{b.user.name}</td>
                    <td className="py-2 pr-4 text-muted">{b.note ?? ""}</td>
                    <td className="py-2 text-right">
                      <form action={cancelBooking.bind(null, b.id)}>
                        <button type="submit" className="btn-danger px-3 py-1">
                          Cancel
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
