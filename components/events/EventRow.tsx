import Link from "next/link";
import { categoryLabel } from "@/lib/events";
import { formatTimeRange, stockholmParts } from "@/lib/format";
import type { EventCategory } from "@/lib/generated/prisma/enums";

type Props = {
  event: {
    id: string;
    title: string;
    category: EventCategory;
    startTime: Date;
    endTime: Date;
    capacity: number | null;
    room: { name: string } | null;
    _count: { registrations: number };
  };
  myStatus?: "CONFIRMED" | "WAITLISTED";
};

// One event in a list: date on the left, details in the middle, spots on the right.
export default function EventRow({ event, myStatus }: Props) {
  const d = stockholmParts(event.startTime);
  const spotsLeft = event.capacity ? event.capacity - event._count.registrations : null;

  return (
    <li>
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
        <div className="shrink-0 self-center text-right text-sm">
          {myStatus === "CONFIRMED" && <p className="font-semibold text-primary">You&apos;re going</p>}
          {myStatus === "WAITLISTED" && <p className="font-semibold text-warning">On waitlist</p>}
          {spotsLeft !== null && (
            <p className={spotsLeft > 0 ? "text-muted" : "text-danger"}>
              {spotsLeft > 0 ? `${spotsLeft} spots left` : "Full, waitlist open"}
            </p>
          )}
        </div>
      </Link>
    </li>
  );
}
