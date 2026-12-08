import "server-only";
import { prisma } from "@/lib/prisma";
import { CLOSE_HOUR, OPEN_HOUR } from "@/lib/rules";
import { formatLongDate, formatTimeRange, stockholmDate, stockholmParts } from "@/lib/format";

// The site's public address, used for links in the Discord message.
// Vercel sets VERCEL_PROJECT_PRODUCTION_URL automatically.
function siteUrl() {
  if (process.env.APP_URL) return process.env.APP_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}

// Collects today's events and bookings and turns them into a Discord message.
export async function buildDailySummary(now = new Date()) {
  const today = stockholmParts(now).dateKey;
  const dayStart = stockholmDate(today, 0);
  const dayEnd = stockholmDate(today, 24);

  const [events, rooms] = await Promise.all([
    prisma.event.findMany({
      where: { startTime: { lt: dayEnd }, endTime: { gt: dayStart } },
      orderBy: { startTime: "asc" },
      include: { room: { select: { name: true } }, _count: { select: { registrations: { where: { status: "CONFIRMED" } } } } },
    }),
    prisma.room.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      include: {
        bookings: {
          where: { startTime: { lt: dayEnd }, endTime: { gt: dayStart } },
          orderBy: { startTime: "asc" },
          include: { user: { select: { name: true } } },
        },
      },
    }),
  ]);

  const eventLines = events.length
    ? events.map((e) => {
        const spots = e.capacity ? `, ${e._count.registrations}/${e.capacity} signed up` : "";
        return `**${e.title}** ${formatTimeRange(e.startTime, e.endTime)}${e.room ? ` in ${e.room.name}` : ""}${spots}`;
      })
    : ["No events today."];

  const bookedRooms = rooms.filter((r) => r.bookings.length > 0);
  const freeRooms = rooms.filter((r) => r.bookings.length === 0);

  const bookingLines = bookedRooms.length
    ? bookedRooms.map(
        (r) =>
          `**${r.name}**: ${r.bookings
            .map((b) => `${formatTimeRange(b.startTime, b.endTime)} (${b.user.name.split(" ")[0]})`)
            .join(", ")}`,
      )
    : ["No bookings yet."];

  const freeLine = freeRooms.length ? freeRooms.map((r) => r.name).join(", ") : "Every room has at least one booking.";

  const url = siteUrl();

  return {
    username: "Stroll Hub",
    embeds: [
      {
        title: `Today at Stroll – ${formatLongDate(now)}`,
        url,
        color: 0x0f7b5f,
        description: `Open ${String(OPEN_HOUR).padStart(2, "0")}:00–${CLOSE_HOUR}:00.`,
        fields: [
          { name: "Events", value: eventLines.join("\n").slice(0, 1024) },
          { name: "Room bookings", value: bookingLines.join("\n").slice(0, 1024) },
          { name: "Free all day", value: freeLine.slice(0, 1024) },
          { name: "Book a room", value: `${url}/rooms` },
        ],
      },
    ],
  };
}

export type DiscordPayload = Awaited<ReturnType<typeof buildDailySummary>>;

export async function sendToDiscord(payload: DiscordPayload) {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  if (!webhookUrl) {
    return { ok: false, error: "DISCORD_WEBHOOK_URL is not set." };
  }

  const res = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    return { ok: false, error: `Discord answered ${res.status}.` };
  }
  return { ok: true as const };
}
