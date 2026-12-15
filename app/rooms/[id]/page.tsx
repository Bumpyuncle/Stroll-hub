import type { Metadata } from "next";
import AutoRefresh from "@/components/AutoRefresh";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/dal";
import { getRoomDay } from "@/lib/booking";
import { roomTypeInfo } from "@/lib/rooms";
import { MAX_DAYS_AHEAD } from "@/lib/rules";
import { addDays, formatDate, formatDateKey, formatTimeRange, isDateKey, stockholmParts } from "@/lib/format";
import RoomDayPlanner from "@/components/rooms/RoomDayPlanner";
import Cover from "@/components/ui/Cover";

export async function generateMetadata({ params }: PageProps<"/rooms/[id]">): Promise<Metadata> {
  const { id } = await params;
  const room = await prisma.room.findUnique({ where: { id }, select: { name: true } });
  return { title: room?.name ?? "Room not found" };
}

export default async function RoomPage({ params, searchParams }: PageProps<"/rooms/[id]">) {
  const { id } = await params;
  const query = await searchParams;

  const today = stockholmParts(new Date()).dateKey;
  const lastDay = addDays(today, MAX_DAYS_AHEAD);
  const requested = isDateKey(query.date) ? query.date : today;
  const dateKey = requested < today ? today : requested > lastDay ? lastDay : requested;

  const [room, user] = await Promise.all([prisma.room.findUnique({ where: { id } }), getCurrentUser()]);
  if (!room || !room.isActive) notFound();

  const { slots, maxLength } = await getRoomDay(room.id, dateKey, user?.id ?? null);

  // After a booking the action sends us here with ?booked=<id>.
  const justBooked =
    user && typeof query.booked === "string"
      ? await prisma.booking.findFirst({ where: { id: query.booked, userId: user.id } })
      : null;
  const info = roomTypeInfo[room.type];

  const canBook = Boolean(user && (user.membershipStatus === "PAID" || user.role === "ADMIN"));
  const cantBookReason = !user
    ? "Log in as a paying member to book this room."
    : "Your membership isn't paid yet. Pay the fee on your membership page to start booking.";

  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i));

  return (
    <div className="space-y-8">
      <Link href="/rooms" className="text-[15px] text-muted hover:text-text hover:underline">
        All rooms
      </Link>

      {room.imageUrl && (
        <Cover
          src={room.imageUrl}
          alt={room.name}
          tint={info.tint}
          sizes="(max-width: 1200px) 100vw, 1150px"
          priority
          className="aspect-[21/7] rounded-2xl"
        />
      )}

      <div>
        <p className={`font-semibold ${info.text}`}>{info.label}</p>
        <h1 className="mt-1 text-4xl font-bold tracking-tight">{room.name}</h1>
        <p className="mt-2 max-w-[65ch] text-lg text-muted">{room.description}</p>
        <p className="mt-1 text-sm text-muted">Up to {room.capacity} people</p>
      </div>

      <section aria-labelledby="day-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="day-heading" className="text-2xl font-bold tracking-tight">
            {formatDateKey(dateKey, "long")}
          </h2>
          <form className="flex items-center gap-2" action={`/rooms/${room.id}`}>
            <label htmlFor="date" className="text-sm text-muted">
              Other date
            </label>
            <input key={dateKey} type="date" id="date" name="date" defaultValue={dateKey} min={today} max={lastDay} className="input w-auto" />
            <button type="submit" className="btn-secondary">
              Show
            </button>
          </form>
        </div>

        <nav aria-label="Pick a day" className="flex gap-1 overflow-x-auto pb-1">
          {days.map((d) => {
            const active = d === dateKey;
            const [weekday, day] = formatDateKey(d).split(" ");
            return (
              <Link
                key={d}
                href={`/rooms/${room.id}?date=${d}`}
                aria-current={active ? "date" : undefined}
                className={`min-w-14 shrink-0 rounded-md px-2 py-1.5 text-center ${
                  active ? "bg-text text-white" : "text-muted hover:bg-surface hover:text-text"
                }`}
              >
                <span className="block text-xs">{d === today ? "Today" : weekday}</span>
                <span className="block font-semibold">{day}</span>
              </Link>
            );
          })}
        </nav>

        {justBooked && (
          <p role="status" className="rounded-md bg-success/10 px-4 py-3 text-success">
            Booked {room.name}, {formatDate(justBooked.startTime)}{" "}
            {formatTimeRange(justBooked.startTime, justBooked.endTime)}. You can see it under{" "}
            <Link href="/bookings" className="font-semibold underline">
              My bookings
            </Link>
            .
          </p>
        )}

        <AutoRefresh seconds={30} />

        <RoomDayPlanner
          // A new key after every change resets the form (picked hour, length).
          key={`${dateKey}-${slots.map((s) => s.status).join("")}`}
          roomId={room.id}
          dateKey={dateKey}
          slots={slots}
          maxLength={maxLength}
          canBook={canBook}
          cantBookReason={cantBookReason}
        />
      </section>
    </div>
  );
}
