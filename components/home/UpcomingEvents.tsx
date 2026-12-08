import Link from "next/link";
import { prisma } from "@/lib/prisma";
import EventRow from "@/components/events/EventRow";

export default async function UpcomingEvents() {
  const events = await prisma.event.findMany({
    where: { endTime: { gte: new Date() } },
    orderBy: { startTime: "asc" },
    take: 4,
    include: { room: { select: { name: true } }, _count: { select: { registrations: { where: { status: "CONFIRMED" } } } } },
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
          {events.map((event) => (
            <EventRow key={event.id} event={event} />
          ))}
        </ul>
      )}
    </section>
  );
}
