import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatTimeRange, stockholmParts } from "@/lib/format";

const categoryLabel = {
  TOURNAMENT: "Tournament",
  LAN: "LAN",
  MEETUP: "Meetup",
  WORKSHOP: "Workshop",
} as const;

export default async function UpcomingEvents() {
  const events = await prisma.event.findMany({
    where: { endTime: { gte: new Date() } },
    orderBy: { startTime: "asc" },
    take: 4,
    include: { room: true, _count: { select: { registrations: true } } },
  });

  return (
    <section aria-labelledby="events-heading">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 id="events-heading" className="text-2xl font-bold tracking-tight">
          Coming up
        </h2>
        <Link href="/events" className="font-semibold text-primary hover:underline">
          All events
        </Link>
      </div>

      {events.length === 0 ? (
        <p className="text-muted">No events planned yet. Check back soon.</p>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {events.map((event) => {
            const d = stockholmParts(event.startTime);
            const spotsLeft = event.capacity ? event.capacity - event._count.registrations : null;
            return (
              <li key={event.id}>
                <Link href={`/events/${event.id}`} className="flex gap-5 py-4 hover:bg-surface sm:px-2">
                  <div className="w-12 shrink-0 text-center">
                    <p className="text-2xl font-bold leading-none">{d.day}</p>
                    <p className="text-sm text-muted">{d.month}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-lg font-semibold">{event.title}</p>
                    <p className="text-sm text-muted">
                      {categoryLabel[event.category]}, {formatTimeRange(event.startTime, event.endTime)}
                      {event.room ? `, ${event.room.name}` : ""}
                    </p>
                  </div>
                  {spotsLeft !== null && (
                    <p className={`shrink-0 self-center text-sm ${spotsLeft > 0 ? "text-muted" : "text-danger"}`}>
                      {spotsLeft > 0 ? `${spotsLeft} spots left` : "Full"}
                    </p>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
