"use client";

import { useActionState } from "react";
import ImageField from "@/components/admin/ImageField";
import { saveRoom } from "@/app/actions/admin";
import { roomTypeLabels } from "@/lib/rooms-shared";

type Props = {
  roomId: string | null;
  defaults?: { name: string; description: string; type: string; capacity: number; isActive: boolean; imageUrl?: string | null };
};

function FieldError({ messages }: { messages?: string[] }) {
  return messages ? <p className="mt-1 text-sm text-danger">{messages[0]}</p> : null;
}

export default function RoomForm({ roomId, defaults }: Props) {
  const [state, action, pending] = useActionState(saveRoom.bind(null, roomId), undefined);
  const e = state?.fieldErrors;

  return (
    <form action={action} className="max-w-2xl space-y-5">
      {state?.error && (
        <p role="alert" className="rounded-md bg-danger/5 px-3 py-2 text-danger">
          {state.error}
        </p>
      )}

      <div>
        <label htmlFor="name" className="label">
          Name
        </label>
        <input id="name" name="name" defaultValue={defaults?.name} className="input" />
        <FieldError messages={e?.name} />
      </div>

      <div>
        <label htmlFor="description" className="label">
          Description
        </label>
        <textarea id="description" name="description" rows={3} defaultValue={defaults?.description} className="input" />
        <FieldError messages={e?.description} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="type" className="label">
            Type
          </label>
          <select id="type" name="type" defaultValue={defaults?.type ?? "PC"} className="input">
            {Object.entries(roomTypeLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="capacity" className="label">
            Max people
          </label>
          <input id="capacity" name="capacity" type="number" min={1} defaultValue={defaults?.capacity ?? 4} className="input" />
          <FieldError messages={e?.capacity} />
        </div>
      </div>

      <ImageField currentUrl={defaults?.imageUrl} errors={e?.image} />

      <label className="flex items-center gap-2">
        <input type="checkbox" name="isActive" defaultChecked={defaults?.isActive ?? true} className="h-4 w-4 accent-primary" />
        <span>Members can book this room</span>
      </label>

      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Saving..." : roomId ? "Save changes" : "Create room"}
      </button>
    </form>
  );
}
