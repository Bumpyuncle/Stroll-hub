import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import EventForm from "@/components/admin/EventForm";

export const metadata: Metadata = { title: "New event" };

export default async function NewEventPage() {
  const rooms = await prisma.room.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true } });

  return (
    <div className="space-y-6">
      <Link href="/admin/events" className="text-[15px] text-muted hover:text-text hover:underline">
        Back to events
      </Link>
      <h2 className="text-xl font-bold">New event</h2>
      <EventForm eventId={null} rooms={rooms} />
    </div>
  );
}
