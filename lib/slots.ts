// Pure helpers for the booking grid. No database here,
// so they are easy to unit test (see tests/slots.test.ts).
import { MAX_BOOKING_HOURS } from "@/lib/rules";

export type SlotStatus = "free" | "booked" | "mine" | "event" | "past";

export type Slot = {
  hour: number;
  status: SlotStatus;
  label?: string; // who booked it, or the event name
};

// For each free start hour: how many hours in a row are free (at most MAX_BOOKING_HOURS).
export function computeMaxLength(slots: Slot[], max = MAX_BOOKING_HOURS) {
  const maxLength: Record<number, number> = {};
  slots.forEach((slot, i) => {
    if (slot.status !== "free") return;
    let length = 0;
    while (length < max && slots[i + length]?.status === "free") length++;
    maxLength[slot.hour] = length;
  });
  return maxLength;
}
