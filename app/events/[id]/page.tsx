import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/dal";
import { categoryLabel } from "@/lib/events";
import { formatLongDate, formatTimeRange } from "@/lib/format";
import EventSignup from "@/components/events/EventSignup";
import Cover from "@/components/ui/Cover";
import { categoryColor } from "@/lib/events";

async function getEvent(id: string) {
  return prisma.event.findUnique({
    where: { id },
    include: {
      room: true,
      registrations: {
        orderBy: { createdAt: "asc" },
        include: { user: { select: { id: true, name: true } } },
      },
    },
  });
}

export async function generateMetadata({ params }: PageProps<"/events/[id]">): Promise<Metadata> {
  const { id } = await params;
  const event = await prisma.event.findUnique({ where: { id }, select: { title: true } });
  return { title: event?.title ?? "Event not found" };
}

export default async function EventPage({ params }: PageProps<"/events/[id]">) {
  const { id } = await params;
  const [event, user] = await Promise.all([getEvent(id), getCurrentUser()]);
  if (!event) notFound();

  const confirmed = event.registrations.filter((r) => r.status === "CONFIRMED");
  const waitlist = event.registrations.filter((r) => r.status === "WAITLISTED");
  const taken = confirmed.length;
  const isFull = event.capacity !== null && taken >= event.capacity;
  const hasEnded = event.endTime < new Date();
  const mine = user ? event.registrations.find((r) => r.user.id === user.id) : undefined;
  const waitlistPosition = mine?.status === "WAITLISTED" ? waitlist.findIndex((r) => r.user.id === user?.id) + 1 : null;

  return (
    <div className="space-y-8">
      <Link href="/events" className="text-[15px] text-muted hover:text-text hover:underline">
        Back to events
      </Link>

      {event.imageUrl && (
        <Cover
          src={event.imageUrl}
          alt={event.title}
          tint={categoryColor[event.category]}
          sizes="(max-width: 1200px) 100vw, 1150px"
          priority
          className="aspect-[21/8] rounded-2xl"
        />
      )}

      <div className="grid gap-10 md:grid-cols-[1fr_18rem]">
        <article>
          <p className="font-semibold text-primary">{categoryLabel[event.category]}</p>
          <h1 className="mt-1 text-4xl font-bold leading-tight tracking-tight">{event.title}</h1>

          <dl className="mt-6 grid grid-cols-[6rem_1fr] gap-y-2 text-[15px]">
            <dt className="text-muted">When</dt>
            <dd>
              {formatLongDate(event.startTime)}, {formatTimeRange(event.startTime, event.endTime)}
            </dd>
            <dt className="text-muted">Where</dt>
            <dd>
              {event.room ? (
                <Link href={`/rooms/${event.room.id}`} className="hover:underline">
                  {event.room.name}
                </Link>
              ) : (
                "Not decided yet"
              )}
            </dd>
            <dt className="text-muted">Spots</dt>
            <dd>
              {event.capacity ? `${taken} of ${event.capacity} taken` : `${taken} signed up, no limit`}
              {waitlist.length > 0 && `, ${waitlist.length} on the waitlist`}
            </dd>
          </dl>

          <p className="mt-6 max-w-[65ch] whitespace-pre-line text-lg">{event.description}</p>
        </article>

        <aside className="space-y-8">
          <div className="rounded-lg bg-surface p-5">
            <EventSignup
              eventId={event.id}
              loggedIn={Boolean(user)}
              myStatus={mine?.status ?? null}
              waitlistPosition={waitlistPosition}
              isFull={isFull}
              hasEnded={hasEnded}
            />
          </div>

          <div>
            <h2 className="mb-2 font-bold">Who&apos;s going</h2>
            {!user ? (
              <p className="text-sm text-muted">Log in to see who is going.</p>
            ) : taken === 0 ? (
              <p className="text-sm text-muted">Nobody yet. Be the first.</p>
            ) : (
              <ul className="space-y-1 text-[15px]">
                {confirmed.map((r) => (
                  <li key={r.user.id}>
                    {r.user.name}
                    {r.user.id === user.id && <span className="text-muted"> (you)</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
