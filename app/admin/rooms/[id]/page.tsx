import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import RoomForm from "@/components/admin/RoomForm";

export const metadata: Metadata = { title: "Edit room" };

export default async function EditRoomPage({ params }: PageProps<"/admin/rooms/[id]">) {
  const { id } = await params;
  const room = await prisma.room.findUnique({ where: { id } });
  if (!room) notFound();

  return (
    <div className="space-y-6">
      <Link href="/admin/rooms" className="text-[15px] text-muted hover:text-text hover:underline">
        Back to rooms
      </Link>
      <h2 className="text-xl font-bold">Edit {room.name}</h2>
      <p className="max-w-2xl text-sm text-muted">
        To stop bookings without losing the room&apos;s history, untick &quot;Members can book this room&quot; instead of
        deleting it.
      </p>
      <RoomForm
        roomId={room.id}
        defaults={{
          name: room.name,
          description: room.description,
          type: room.type,
          capacity: room.capacity,
          isActive: room.isActive,
          imageUrl: room.imageUrl,
        }}
      />
    </div>
  );
}
