"use client";

import { useActionState } from "react";
import ImageField from "@/components/admin/ImageField";
import { saveEvent } from "@/app/actions/admin";
import { categories, categoryLabel } from "@/lib/events";

type Props = {
  eventId: string | null;
  rooms: { id: string; name: string }[];
  defaults?: {
    title: string;
    description: string;
    category: string;
    date: string;
    startHour: number;
    endHour: number;
    capacity: number | null;
    roomId: string | null;
    imageUrl?: string | null;
  };
};

const hours = Array.from({ length: 25 }, (_, i) => i);
const pad = (h: number) => `${String(h).padStart(2, "0")}:00`;

function FieldError({ messages }: { messages?: string[] }) {
  return messages ? <p className="mt-1 text-sm text-danger">{messages[0]}</p> : null;
}

export default function EventForm({ eventId, rooms, defaults }: Props) {
  const [state, action, pending] = useActionState(saveEvent.bind(null, eventId), undefined);
  const e = state?.fieldErrors;

  return (
    <form action={action} className="max-w-2xl space-y-5">
      {state?.error && (
        <p role="alert" className="rounded-md bg-danger/5 px-3 py-2 text-danger">
          {state.error}
        </p>
      )}

      <div>
        <label htmlFor="title" className="label">
          Title
        </label>
        <input id="title" name="title" defaultValue={defaults?.title} className="input" />
        <FieldError messages={e?.title} />
      </div>

      <div>
        <label htmlFor="description" className="label">
          Description
        </label>
        <textarea id="description" name="description" rows={5} defaultValue={defaults?.description} className="input" />
        <FieldError messages={e?.description} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="category" className="label">
            Type
          </label>
          <select id="category" name="category" defaultValue={defaults?.category ?? "MEETUP"} className="input">
            {categories.map((c) => (
              <option key={c} value={c}>
                {categoryLabel[c]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="roomId" className="label">
            Room
          </label>
          <select id="roomId" name="roomId" defaultValue={defaults?.roomId ?? ""} className="input">
            <option value="">No room / not decided</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <div>
          <label htmlFor="date" className="label">
            Date
          </label>
          <input id="date" name="date" type="date" defaultValue={defaults?.date} className="input" />
          <FieldError messages={e?.date} />
        </div>
        <div>
          <label htmlFor="startHour" className="label">
            Starts
          </label>
          <select id="startHour" name="startHour" defaultValue={defaults?.startHour ?? 18} className="input">
            {hours.slice(0, 24).map((h) => (
              <option key={h} value={h}>
                {pad(h)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="endHour" className="label">
            Ends
          </label>
          <select id="endHour" name="endHour" defaultValue={defaults?.endHour ?? 21} className="input">
            {hours.slice(1).map((h) => (
              <option key={h} value={h}>
                {pad(h)}
              </option>
            ))}
          </select>
          <FieldError messages={e?.endHour} />
        </div>
      </div>

      <ImageField currentUrl={defaults?.imageUrl} errors={e?.image} />

      <div className="max-w-48">
        <label htmlFor="capacity" className="label">
          Spots <span className="font-normal text-muted">(empty = no limit)</span>
        </label>
        <input id="capacity" name="capacity" type="number" min={1} defaultValue={defaults?.capacity ?? ""} className="input" />
        <FieldError messages={e?.capacity} />
      </div>

      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Saving..." : eventId ? "Save changes" : "Create event"}
      </button>
    </form>
  );
}
