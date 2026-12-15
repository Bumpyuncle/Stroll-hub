import Link from "next/link";
import Cover from "@/components/ui/Cover";
import { categoryLabel } from "@/lib/events";
import { formatMonth, formatTime, formatWeekday, relativeDay, stockholmParts } from "@/lib/format";
import type { EventCategory } from "@/lib/generated/prisma/enums";

type Props = {
  event: {
    id: string;
    title: string;
    description: string;
    category: EventCategory;
    startTime: Date;
    capacity: number | null;
    imageUrl: string | null;
    room: { name: string } | null;
    _count: { registrations: number };
  };
};

// The next event, shown as a big poster at the top of the start page.
export default function FeaturedEvent({ event }: Props) {
  const spotsLeft = event.capacity ? event.capacity - event._count.registrations : null;
  const spots =
    spotsLeft === null ? "No limit on spots." : spotsLeft > 0 ? `${spotsLeft} spots left.` : "Full, waitlist open.";

  return (
    <section className="flex flex-wrap overflow-hidden rounded-[20px] bg-text text-white">
      <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-5 p-8 sm:p-14">
        <p className="flex flex-wrap gap-2.5">
          <span className="rounded-full px-3 py-1.5 text-sm font-bold" style={{ background: "#5DCAA5", color: "#08362A" }}>
            {categoryLabel[event.category]}
          </span>
          <span className="rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold">
            {relativeDay(event.startTime)}, {formatTime(event.startTime)}
          </span>
        </p>
        <div className="flex items-end gap-6">
          <p className="text-[120px] font-bold leading-[0.85] tracking-tighter sm:text-[160px]" style={{ color: "#5DCAA5" }}>
            {stockholmParts(event.startTime).day}
          </p>
          <p className="mb-2.5 text-2xl font-semibold leading-tight text-[#B8C0CE]">
            {formatMonth(event.startTime)}
            <br />
            {formatWeekday(event.startTime)}
          </p>
        </div>
        <h1 className="text-5xl font-bold leading-none tracking-tight sm:text-6xl">{event.title}</h1>
        <p className="max-w-[52ch] text-xl leading-relaxed text-[#D5DAE3]">
          {event.description}
          {event.room ? ` In the ${event.room.name}.` : ""} {spots}
        </p>
        <div className="mt-2 flex flex-wrap gap-3">
          <Link href={`/events/${event.id}`} className="btn text-lg" style={{ background: "#5DCAA5", color: "#08362A" }}>
            Sign up
          </Link>
          <Link href="/events" className="btn border border-white/40 text-lg text-white hover:bg-white/10">
            All events
          </Link>
        </div>
      </div>
      <Cover
        src={event.imageUrl}
        alt={event.title}
        tint="#2B3447"
        sizes="(max-width: 1000px) 100vw, 600px"
        priority
        className="min-h-[320px] flex-[1_1_420px] sm:min-h-[520px]"
      />
    </section>
  );
}
