import Link from "next/link";
import { categoryColor, categoryLabel } from "@/lib/events";
import { formatTime, stockholmParts } from "@/lib/format";
import type { EventCategory } from "@/lib/generated/prisma/enums";

type Props = {
  event: {
    id: string;
    title: string;
    category: EventCategory;
    startTime: Date;
    capacity: number | null;
    _count: { registrations: number };
  };
};

// A coloured "ticket" for one upcoming event.
export default function EventTicket({ event }: Props) {
  const d = stockholmParts(event.startTime);
  const spotsLeft = event.capacity ? event.capacity - event._count.registrations : null;

  return (
    <Link
      href={`/events/${event.id}`}
      className="flex flex-col overflow-hidden rounded-2xl border border-border bg-white transition-transform hover:-translate-y-0.5"
    >
      <div className="flex items-end justify-between px-5 py-5 text-white" style={{ background: categoryColor[event.category] }}>
        <p className="text-6xl font-bold leading-[0.9]">{d.day}</p>
        <p className="text-right text-[15px] font-semibold">
          {d.month}
          <br />
          {formatTime(event.startTime)}
        </p>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 px-5 py-5">
        <p className="text-sm font-bold text-muted">{categoryLabel[event.category]}</p>
        <p className="text-[22px] font-bold leading-tight">{event.title}</p>
        <p className="mt-auto pt-3 text-[15px] text-muted">
          {spotsLeft === null ? "No limit" : spotsLeft > 0 ? `${spotsLeft} spots left` : "Full, waitlist open"}
        </p>
      </div>
    </Link>
  );
}
