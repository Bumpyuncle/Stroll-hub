import "server-only";
import { prisma } from "@/lib/prisma";
import { CLOSE_HOUR, MAX_BOOKING_HOURS, OPEN_HOUR } from "@/lib/rules";
import { stockholmDate, stockholmParts } from "@/lib/format";

export type SlotStatus = "free" | "booked" | "mine" | "event" | "past";

export type Slot = {
  hour: number;
  status: SlotStatus;
  label?: string; // who booked it, or the event name
};

// Builds the day plan for one room: one slot per hour from opening to closing.
export async function getRoomDay(roomId: string, dateKey: string, viewerId: string | null) {
  const dayStart = stockholmDate(dateKey, OPEN_HOUR);
  const dayEnd = stockholmDate(dateKey, CLOSE_HOUR);
  const now = new Date();

  const [bookings, events] = await Promise.all([
    prisma.booking.findMany({
      where: { roomId, startTime: { lt: dayEnd }, endTime: { gt: dayStart } },
      include: { user: { select: { id: true, name: true } } },
    }),
    prisma.event.findMany({
      where: { roomId, startTime: { lt: dayEnd }, endTime: { gt: dayStart } },
      select: { id: true, title: true, startTime: true, endTime: true },
    }),
  ]);

  const slots: Slot[] = [];
  for (let hour = OPEN_HOUR; hour < CLOSE_HOUR; hour++) {
    const slotStart = stockholmDate(dateKey, hour);
    const slotEnd = stockholmDate(dateKey, hour + 1);
    const overlaps = (s: Date, e: Date) => s < slotEnd && e > slotStart;

    const event = events.find((e) => overlaps(e.startTime, e.endTime));
    const booking = bookings.find((b) => overlaps(b.startTime, b.endTime));

    if (event) {
      slots.push({ hour, status: "event", label: event.title });
    } else if (booking) {
      const mine = booking.user.id === viewerId;
      slots.push({
        hour,
        status: mine ? "mine" : "booked",
        label: viewerId ? booking.user.name.split(" ")[0] : undefined,
      });
    } else if (slotEnd <= now) {
      slots.push({ hour, status: "past" });
    } else if (slotStart < now) {
      // The current hour has already started – can't book it.
      slots.push({ hour, status: "past" });
    } else {
      slots.push({ hour, status: "free" });
    }
  }

  // For each free start hour: how many hours in a row are free (max 3).
  const maxLength: Record<number, number> = {};
  slots.forEach((slot, i) => {
    if (slot.status !== "free") return;
    let length = 0;
    while (length < MAX_BOOKING_HOURS && slots[i + length]?.status === "free") length++;
    maxLength[slot.hour] = length;
  });

  return { slots, maxLength };
}

// Is the room in use right now, and until when?
export async function getRoomNowStatus(roomId: string) {
  const now = new Date();
  const current = await prisma.booking.findFirst({
    where: { roomId, startTime: { lte: now }, endTime: { gt: now } },
    select: { endTime: true },
  });
  const event = await prisma.event.findFirst({
    where: { roomId, startTime: { lte: now }, endTime: { gt: now } },
    select: { endTime: true, title: true },
  });
  const busyUntil = [current?.endTime, event?.endTime].filter(Boolean) as Date[];
  const openNow = (() => {
    const h = stockholmParts(now).hours;
    return h >= OPEN_HOUR && h < CLOSE_HOUR;
  })();
  return {
    openNow,
    busyUntil: busyUntil.length ? new Date(Math.max(...busyUntil.map((d) => d.getTime()))) : null,
  };
}
