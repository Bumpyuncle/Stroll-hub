import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/dal";
import { categories, categoryLabel } from "@/lib/events";
import { TIME_ZONE } from "@/lib/format";
import EventRow from "@/components/events/EventRow";
import type { EventCategory } from "@/lib/generated/prisma/enums";

export const metadata: Metadata = { title: "Events" };

function monthHeading(date: Date) {
  return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: TIME_ZONE }).format(date);
}

export default async function EventsPage({ searchParams }: PageProps<"/events">) {
  const params = await searchParams;
  const show = params.show === "past" ? "past" : "upcoming";
  const category = categories.includes(params.category as EventCategory) ? (params.category as EventCategory) : undefined;

  const now = new Date();
  const user = await getCurrentUser();

  const events = await prisma.event.findMany({
    where: {
      ...(show === "past" ? { endTime: { lt: now } } : { endTime: { gte: now } }),
      ...(category ? { category } : {}),
    },
    orderBy: { startTime: show === "past" ? "desc" : "asc" },
    include: {
      room: { select: { name: true } },
      _count: { select: { registrations: { where: { status: "CONFIRMED" } } } },
      registrations: user ? { where: { userId: user.id }, select: { status: true } } : false,
    },
  });

  // Group events by month so the list is easy to scan.
  const groups = new Map<string, typeof events>();
  for (const event of events) {
    const key = monthHeading(event.startTime);
    groups.set(key, [...(groups.get(key) ?? []), event]);
  }

  // Builds a link that keeps the other filter.
  const href = (next: { show?: string; category?: string }) => {
    const q = new URLSearchParams();
    const s = next.show ?? show;
    const c = "category" in next ? next.category : category;
    if (s === "past") q.set("show", "past");
    if (c) q.set("category", c);
    const qs = q.toString();
    return qs ? `/events?${qs}` : "/events";
  };

  const filterClass = (active: boolean) =>
    `rounded-md px-3 py-1.5 text-[15px] ${active ? "bg-text text-white" : "text-muted hover:bg-surface hover:text-text"}`;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Events</h1>
          <p className="mt-1 text-muted">Tournaments, LAN nights, meetups and workshops at the club.</p>
        </div>
        <div className="flex gap-1">
          <Link href={href({ show: "upcoming" })} className={filterClass(show === "upcoming")}>
            Upcoming
          </Link>
          <Link href={href({ show: "past" })} className={filterClass(show === "past")}>
            Past
          </Link>
        </div>
      </div>

      <nav aria-label="Filter by category" className="flex flex-wrap gap-1 border-b border-border pb-3">
        <Link href={href({ category: undefined })} className={filterClass(!category)}>
          All
        </Link>
        {categories.map((c) => (
          <Link key={c} href={href({ category: c })} className={filterClass(category === c)}>
            {categoryLabel[c]}
          </Link>
        ))}
      </nav>

      {events.length === 0 ? (
        <p className="text-muted">
          {show === "past" ? "No past events here." : "No upcoming events here yet."}
        </p>
      ) : (
        [...groups.entries()].map(([month, list]) => (
          <section key={month}>
            <h2 className="mb-2 text-lg font-bold">{month}</h2>
            <ul className="divide-y divide-border border-y border-border">
              {list.map((event) => (
                <EventRow
                  key={event.id}
                  event={event}
                  myStatus={Array.isArray(event.registrations) ? event.registrations[0]?.status : undefined}
                />
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
