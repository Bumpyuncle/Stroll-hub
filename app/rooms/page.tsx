import type { Metadata } from "next";
import AutoRefresh from "@/components/AutoRefresh";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/dal";
import { getRoomNowStatus } from "@/lib/booking";
import { roomTypeInfo } from "@/lib/rooms";
import Cover from "@/components/ui/Cover";
import { formatTime } from "@/lib/format";
import { MAX_BOOKING_HOURS, MAX_DAYS_AHEAD } from "@/lib/rules";

export const metadata: Metadata = { title: "Book a room" };

export default async function RoomsPage() {
  const [rooms, user] = await Promise.all([
    prisma.room.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    getCurrentUser(),
  ]);
  const statuses = await Promise.all(rooms.map((r) => getRoomNowStatus(r.id)));
  const canBook = user && (user.membershipStatus === "PAID" || user.role === "ADMIN");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Book a room</h1>
        <p className="mt-1 max-w-[65ch] text-muted">
          Pick a room to see its free times. You can book up to {MAX_BOOKING_HOURS} hours at a time, up to{" "}
          {MAX_DAYS_AHEAD} days ahead.
        </p>
      </div>

      {!user ? (
        <p className="rounded-md bg-surface px-4 py-3">
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Log in
          </Link>{" "}
          to book. Only paying members can book rooms.
        </p>
      ) : !canBook ? (
        <p className="rounded-md bg-warning/10 px-4 py-3 text-warning">
          Your membership isn&apos;t paid yet. You can look at free times, but you need to{" "}
          <Link href="/membership" className="font-semibold underline">
            pay the fee
          </Link>{" "}
          before you can book.
        </p>
      ) : null}

      <AutoRefresh seconds={30} />
      <ul className="divide-y divide-border border-y border-border">
        {rooms.map((room, i) => {
          const info = roomTypeInfo[room.type];
          const status = statuses[i];
          return (
            <li key={room.id}>
              <Link href={`/rooms/${room.id}`} className="flex gap-5 py-5 hover:bg-surface sm:px-2">
                <Cover
                  src={room.imageUrl}
                  alt=""
                  tint={info.tint}
                  sizes="128px"
                  className="h-24 w-32 shrink-0 rounded-xl"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-lg font-semibold">{room.name}</p>
                  <p className="text-muted">{room.description}</p>
                  <p className="mt-1 text-sm text-muted">
                    {info.label}, up to {room.capacity} people
                  </p>
                </div>
                <p className="shrink-0 self-center text-right text-sm">
                  {!status.openNow ? (
                    <span className="text-muted">Closed now</span>
                  ) : status.busyUntil ? (
                    <span className="text-muted">In use until {formatTime(status.busyUntil)}</span>
                  ) : (
                    <span className="font-semibold text-success">Free now</span>
                  )}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
