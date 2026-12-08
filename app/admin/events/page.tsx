import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { categoryLabel } from "@/lib/events";
import { formatDate, formatTimeRange } from "@/lib/format";
import Pagination, { getPage } from "@/components/Pagination";

export const metadata: Metadata = { title: "Manage events" };

const PAGE_SIZE = 20;

export default async function AdminEventsPage({ searchParams }: PageProps<"/admin/events">) {
  const { page, skip, take } = getPage((await searchParams).page, PAGE_SIZE);
  const [events, total] = await Promise.all([
    prisma.event.findMany({
      orderBy: { startTime: "desc" },
      skip,
      take,
      include: { room: { select: { name: true } }, _count: { select: { registrations: { where: { status: "CONFIRMED" } } } } },
    }),
    prisma.event.count(),
  ]);
  const now = new Date();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Events</h2>
        <Link href="/admin/events/new" className="btn-primary">
          New event
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-[15px]">
          <thead className="border-b border-border text-sm text-muted">
            <tr>
              <th className="py-2 pr-4 font-semibold">Event</th>
              <th className="py-2 pr-4 font-semibold">When</th>
              <th className="py-2 pr-4 font-semibold">Room</th>
              <th className="py-2 pr-4 font-semibold">Signed up</th>
              <th className="py-2 font-semibold">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {events.map((e) => (
              <tr key={e.id} className={e.endTime < now ? "text-muted" : ""}>
                <td className="py-3 pr-4">
                  <p className="font-semibold">{e.title}</p>
                  <p className="text-sm text-muted">{categoryLabel[e.category]}</p>
                </td>
                <td className="whitespace-nowrap py-3 pr-4">
                  {formatDate(e.startTime)} {formatTimeRange(e.startTime, e.endTime)}
                </td>
                <td className="py-3 pr-4">{e.room?.name ?? "None"}</td>
                <td className="py-3 pr-4">
                  {e._count.registrations}
                  {e.capacity ? ` / ${e.capacity}` : ""}
                </td>
                <td className="py-3 text-right">
                  <Link href={`/admin/events/${e.id}`} className="btn-secondary">
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination page={page} pageCount={Math.ceil(total / PAGE_SIZE)} href={(p) => `/admin/events?page=${p}`} />
    </div>
  );
}
