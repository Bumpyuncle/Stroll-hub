import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { deleteEvent } from "@/app/actions/admin";
import { stockholmParts } from "@/lib/format";
import EventForm from "@/components/admin/EventForm";

export const metadata: Metadata = { title: "Edit event" };

export default async function EditEventPage({ params }: PageProps<"/admin/events/[id]">) {
  const { id } = await params;
  const [event, rooms] = await Promise.all([
    prisma.event.findUnique({ where: { id }, include: { _count: { select: { registrations: true } } } }),
    prisma.room.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!event) notFound();

  const start = stockholmParts(event.startTime);
  const end = stockholmParts(event.endTime);

  return (
    <div className="space-y-6">
      <Link href="/admin/events" className="text-[15px] text-muted hover:text-text hover:underline">
        Back to events
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-bold">Edit {event.title}</h2>
        <Link href={`/events/${event.id}`} className="font-semibold text-primary hover:underline">
          View event page
        </Link>
      </div>

      <EventForm
        eventId={event.id}
        rooms={rooms}
        defaults={{
          title: event.title,
          description: event.description,
          category: event.category,
          date: start.dateKey,
          startHour: Math.floor(start.hours),
          endHour: end.dateKey === start.dateKey ? Math.ceil(end.hours) : 24,
          capacity: event.capacity,
          roomId: event.roomId,
          imageUrl: event.imageUrl,
        }}
      />

      <div className="max-w-2xl border-t border-border pt-6">
        <h3 className="font-semibold">Delete event</h3>
        <p className="mt-1 text-sm text-muted">
          This removes the event and the {event._count.registrations} sign-up
          {event._count.registrations === 1 ? "" : "s"}. It can&apos;t be undone.
        </p>
        <form action={deleteEvent.bind(null, event.id)} className="mt-3">
          <button type="submit" className="btn-danger">
            Delete event
          </button>
        </form>
      </div>
    </div>
  );
}
