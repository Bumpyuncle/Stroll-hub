import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { CLOSE_HOUR, OPEN_HOUR } from "@/lib/rules";
import { roomTypeInfo } from "@/lib/rooms";
import { formatLongDate, formatTimeRange, stockholmParts } from "@/lib/format";

const HOURS = Array.from({ length: CLOSE_HOUR - OPEN_HOUR }, (_, i) => OPEN_HOUR + i);
const SPAN = CLOSE_HOUR - OPEN_HOUR;

// Percent from the left edge of the day for a given hour.
const toPercent = (hour: number) => ((hour - OPEN_HOUR) / SPAN) * 100;

type Props = {
  // Logged-in members see who booked; visitors only see "Booked".
  showNames: boolean;
};

// Today's bookings for every room, drawn as a timeline from opening to closing.
export default async function TodayBoard({ showNames }: Props) {
  const now = new Date();
  const today = stockholmParts(now);
  const dayMs = 24 * 60 * 60 * 1000;

  const rooms = await prisma.room.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    include: {
      bookings: {
        // Fetch a wide window, then keep only bookings on today's Swedish date.
        where: { startTime: { lt: new Date(now.getTime() + dayMs) }, endTime: { gt: new Date(now.getTime() - dayMs) } },
        include: { user: { select: { name: true } } },
        orderBy: { startTime: "asc" },
      },
    },
  });

  const nowHour = today.hours;
  const showNowLine = nowHour >= OPEN_HOUR && nowHour <= CLOSE_HOUR;

  return (
    <section aria-labelledby="today-heading">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="today-heading" className="text-2xl font-bold tracking-tight">
          Today at the club
        </h2>
        <p className="text-muted">{formatLongDate(now)}</p>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <div className="min-w-[720px]">
          {/* Hour labels */}
          <div className="grid grid-cols-[7.5rem_1fr] sm:grid-cols-[10rem_1fr] border-b border-border bg-surface text-xs text-muted">
            <div className="border-r border-border px-3 py-2 font-semibold text-text">Room</div>
            <div className="relative h-8">
              {HOURS.map((h) => (
                <span
                  key={h}
                  className={`absolute top-2 ${h === OPEN_HOUR ? "pl-1" : "-translate-x-1/2"}`}
                  style={{ left: `${toPercent(h)}%` }}
                >
                  {h}
                </span>
              ))}
            </div>
          </div>

          {rooms.map((room) => {
            const info = roomTypeInfo[room.type];
            const todays = room.bookings.filter((b) => stockholmParts(b.startTime).dateKey === today.dateKey);

            return (
              <div key={room.id} className="grid grid-cols-[7.5rem_1fr] sm:grid-cols-[10rem_1fr] border-b border-border last:border-b-0">
                <div className="border-r border-border px-3 py-3">
                  <Link href={`/rooms/${room.id}`} className="font-semibold hover:underline">
                    {room.name}
                  </Link>
                  <p className={`text-xs ${info.text}`}>{info.label}</p>
                </div>

                <div className="relative">
                  {/* Hour grid lines */}
                  {HOURS.slice(1).map((h) => (
                    <span
                      key={h}
                      aria-hidden
                      className="absolute inset-y-0 w-px bg-border/70"
                      style={{ left: `${toPercent(h)}%` }}
                    />
                  ))}

                  {todays.map((b) => {
                    const start = Math.max(stockholmParts(b.startTime).hours, OPEN_HOUR);
                    const end = Math.min(stockholmParts(b.endTime).hours, CLOSE_HOUR);
                    return (
                      <div
                        key={b.id}
                        className={`absolute inset-y-2 overflow-hidden rounded px-2 py-1 text-xs leading-tight text-white ${info.bg}`}
                        style={{ left: `${toPercent(start)}%`, width: `${toPercent(end) - toPercent(start)}%` }}
                        title={`${formatTimeRange(b.startTime, b.endTime)}${showNames ? ` – ${b.user.name}` : ""}`}
                      >
                        <p className="truncate font-semibold">
                          {showNames ? b.user.name.split(" ")[0] : "Booked"}
                        </p>
                        <p className="truncate opacity-90">{formatTimeRange(b.startTime, b.endTime)}</p>
                      </div>
                    );
                  })}

                  {showNowLine && (
                    <span
                      aria-hidden
                      className="absolute inset-y-0 w-0.5 bg-danger"
                      style={{ left: `${toPercent(nowHour)}%` }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <p className="mt-3 text-sm text-muted">
        Empty space is free time.{" "}
        <Link href="/rooms" className="font-semibold text-primary hover:underline">
          Book a room
        </Link>
        .{showNowLine && <span> The red line shows the time right now.</span>}
      </p>
    </section>
  );
}
