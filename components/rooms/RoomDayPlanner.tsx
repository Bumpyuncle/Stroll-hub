"use client";

import { useActionState, useState } from "react";
import { createBooking } from "@/app/actions/bookings";
import type { Slot } from "@/lib/booking";

type Props = {
  roomId: string;
  dateKey: string;
  slots: Slot[];
  maxLength: Record<number, number>;
  canBook: boolean;
  cantBookReason?: string;
};

const pad = (h: number) => `${String(h).padStart(2, "0")}:00`;

const slotStyle: Record<Slot["status"], string> = {
  free: "border-border bg-white hover:border-primary",
  booked: "border-transparent bg-surface text-muted",
  mine: "border-transparent bg-primary/10 text-primary",
  event: "border-transparent bg-room-board/15 text-text",
  past: "border-transparent bg-white text-muted/50",
};

export default function RoomDayPlanner({ roomId, dateKey, slots, maxLength, canBook, cantBookReason }: Props) {
  const [state, action, pending] = useActionState(createBooking.bind(null, roomId), undefined);
  const firstFree = slots.find((s) => s.status === "free")?.hour ?? null;
  const [picked, setStart] = useState<number | null>(firstFree);
  const [hours, setHours] = useState(1);

  // If the picked hour was just booked (by you or someone else), fall back to the first free hour.
  const start = picked !== null && maxLength[picked] ? picked : firstFree;

  const longest = start !== null ? (maxLength[start] ?? 1) : 1;
  const safeHours = Math.min(hours, longest);
  const isSelected = (h: number) => start !== null && h >= start && h < start + safeHours;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_18rem]">
      <ol className="grid grid-cols-2 content-start gap-2 sm:grid-cols-3 md:grid-cols-4" aria-label="Hours">
        {slots.map((slot) => {
          const selectable = slot.status === "free" && canBook;
          const selected = isSelected(slot.hour);
          const text =
            slot.status === "free"
              ? "Free"
              : slot.status === "mine"
                ? "Your booking"
                : slot.status === "event"
                  ? slot.label
                  : slot.status === "booked"
                    ? (slot.label ?? "Booked")
                    : "Passed";

          return (
            <li key={slot.hour}>
              <button
                type="button"
                disabled={!selectable}
                onClick={() => {
                  setStart(slot.hour);
                  setHours(1);
                }}
                aria-pressed={selected}
                className={`w-full rounded-md border px-3 py-2.5 text-left disabled:cursor-default ${
                  selected ? "border-primary bg-primary text-white" : slotStyle[slot.status]
                }`}
              >
                <span className="block font-semibold">{pad(slot.hour)}</span>
                <span className="block truncate text-sm">{text}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="h-fit rounded-lg bg-surface p-5">
        {!canBook ? (
          <p className="text-muted">{cantBookReason}</p>
        ) : start === null ? (
          <p className="text-muted">No free times left this day. Try another day.</p>
        ) : (
          <form action={action} className="space-y-4">
            <input type="hidden" name="date" value={dateKey} />
            <input type="hidden" name="startHour" value={start} />

            <div>
              <p className="label">Start</p>
              <p className="text-lg font-semibold">{pad(start)}</p>
              <p className="text-sm text-muted">Click a free hour to change.</p>
            </div>

            <div>
              <label htmlFor="hours" className="label">
                Length
              </label>
              <select
                id="hours"
                name="hours"
                value={safeHours}
                onChange={(e) => setHours(Number(e.target.value))}
                className="input"
              >
                {Array.from({ length: longest }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? "hour" : "hours"} ({pad(start)}–{pad(start + n)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="note" className="label">
                Note <span className="font-normal text-muted">(optional)</span>
              </label>
              <input id="note" name="note" maxLength={200} placeholder="e.g. Team practice" className="input" />
            </div>

            <button type="submit" disabled={pending} className="btn-primary w-full">
              {pending ? "Booking..." : "Book room"}
            </button>

            {state?.error && (
              <p role="alert" className="text-sm text-danger">
                {state.error}
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
