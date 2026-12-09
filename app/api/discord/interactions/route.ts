// Discord calls this URL when someone uses a Stroll Hub slash command
// (/today, /events, /free). Set it as "Interactions Endpoint URL" in the
// Discord Developer Portal: https://YOUR-SITE/api/discord/interactions
import { prisma } from "@/lib/prisma";
import { buildDailySummary } from "@/lib/discord";
import { verifyDiscordRequest } from "@/lib/discord-verify";
import { categoryLabel } from "@/lib/events";
import { formatDate, formatTime, formatTimeRange, stockholmParts } from "@/lib/format";
import { CLOSE_HOUR, OPEN_HOUR } from "@/lib/rules";

// Discord's numeric codes
const PING = 1;
const APPLICATION_COMMAND = 2;
const PONG = 1;
const MESSAGE = 4;
const EPHEMERAL = 64; // only the person who ran the command sees the answer

const GREEN = 0x0f7b5f;

function reply(data: object) {
  return Response.json({ type: MESSAGE, data });
}

async function eventsAnswer() {
  const events = await prisma.event.findMany({
    where: { endTime: { gte: new Date() } },
    orderBy: { startTime: "asc" },
    take: 5,
    include: { room: { select: { name: true } }, _count: { select: { registrations: { where: { status: "CONFIRMED" } } } } },
  });
  const lines = events.map((e) => {
    const spots = e.capacity ? ` (${e._count.registrations}/${e.capacity})` : "";
    return `**${e.title}** – ${categoryLabel[e.category]}, ${formatDate(e.startTime)} ${formatTimeRange(e.startTime, e.endTime)}${e.room ? `, ${e.room.name}` : ""}${spots}`;
  });
  return { embeds: [{ title: "Coming up at Stroll", color: GREEN, description: lines.join("\n") || "No events planned yet." }] };
}

async function freeAnswer() {
  const now = new Date();
  const hour = stockholmParts(now).hours;
  if (hour < OPEN_HOUR || hour >= CLOSE_HOUR) {
    return { content: `The club is closed now. Open ${OPEN_HOUR}:00–${CLOSE_HOUR}:00.`, flags: EPHEMERAL };
  }
  const rooms = await prisma.room.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    include: {
      bookings: { where: { startTime: { lte: now }, endTime: { gt: now } }, select: { endTime: true } },
      events: { where: { startTime: { lte: now }, endTime: { gt: now } }, select: { endTime: true } },
    },
  });
  const lines = rooms.map((r) => {
    const busy = [...r.bookings, ...r.events].map((b) => b.endTime);
    return busy.length
      ? `🔴 **${r.name}** – in use until ${formatTime(new Date(Math.max(...busy.map((d) => d.getTime()))))}`
      : `🟢 **${r.name}** – free now`;
  });
  return { embeds: [{ title: `Rooms right now (${formatTime(now)})`, color: GREEN, description: lines.join("\n") }] };
}

export async function POST(request: Request) {
  const body = await request.text();
  const ok = verifyDiscordRequest(
    body,
    request.headers.get("x-signature-ed25519"),
    request.headers.get("x-signature-timestamp"),
  );
  if (!ok) return new Response("Invalid request signature", { status: 401 });

  const interaction = JSON.parse(body);

  // Discord checks the endpoint with a PING when you save the URL.
  if (interaction.type === PING) return Response.json({ type: PONG });

  if (interaction.type === APPLICATION_COMMAND) {
    switch (interaction.data?.name) {
      case "today": {
        const { embeds } = await buildDailySummary();
        return reply({ embeds });
      }
      case "events":
        return reply(await eventsAnswer());
      case "free":
        return reply(await freeAnswer());
    }
  }

  return reply({ content: "Unknown command.", flags: EPHEMERAL });
}
