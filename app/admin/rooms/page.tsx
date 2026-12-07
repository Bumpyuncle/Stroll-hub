import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { roomTypeInfo } from "@/lib/rooms";

export const metadata: Metadata = { title: "Manage rooms" };

export default async function AdminRoomsPage() {
  const rooms = await prisma.room.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { bookings: true } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Rooms</h2>
        <Link href="/admin/rooms/new" className="btn-primary">
          New room
        </Link>
      </div>

      <ul className="divide-y divide-border border-y border-border">
        {rooms.map((room) => (
          <li key={room.id} className="flex items-center gap-4 py-4">
            <span aria-hidden className={`h-3 w-3 shrink-0 rounded-sm ${roomTypeInfo[room.type].bg}`} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">
                {room.name}
                {!room.isActive && <span className="ml-2 text-sm font-normal text-warning">Not bookable</span>}
              </p>
              <p className="text-sm text-muted">
                {roomTypeInfo[room.type].label}, up to {room.capacity} people, {room._count.bookings} bookings in total
              </p>
            </div>
            <Link href={`/admin/rooms/${room.id}`} className="btn-secondary">
              Edit
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
