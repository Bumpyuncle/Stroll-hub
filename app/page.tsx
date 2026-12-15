import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/dal";
import { getRoomNowStatus } from "@/lib/booking";
import { categories, categoryLabel } from "@/lib/events";
import AutoRefresh from "@/components/AutoRefresh";
import FeaturedEvent from "@/components/home/FeaturedEvent";
import EventTicket from "@/components/home/EventTicket";
import RoomCard from "@/components/home/RoomCard";
import TodayBoard from "@/components/home/TodayBoard";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const [user, query] = await Promise.all([getCurrentUser(), searchParams]);
  const now = new Date();

  const [events, rooms] = await Promise.all([
    prisma.event.findMany({
      where: { endTime: { gte: now } },
      orderBy: { startTime: "asc" },
      take: 5,
      include: {
        room: { select: { name: true } },
        _count: { select: { registrations: { where: { status: "CONFIRMED" } } } },
      },
    }),
    prisma.room.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
  ]);
  const statuses = await Promise.all(rooms.map((r) => getRoomNowStatus(r.id)));
  const [featured, ...upcoming] = events;

  const isPaid = user?.membershipStatus === "PAID";

  return (
    <div className="space-y-20">
      <AutoRefresh seconds={30} />

      {query.deleted === "1" && (
        <p role="status" className="rounded-md bg-surface px-4 py-3">
          Your account and all your data have been deleted.
        </p>
      )}

      {featured ? (
        <FeaturedEvent event={featured} />
      ) : (
        <section className="rounded-[20px] bg-text p-14 text-white">
          <h1 className="text-6xl font-bold tracking-tight">Stroll Gaming Association</h1>
          <p className="mt-4 max-w-[52ch] text-xl text-[#D5DAE3]">
            PCs, consoles, a board game room and a stream studio. No events planned right now, but the rooms are open.
          </p>
          <Link href="/rooms" className="btn mt-8 text-lg" style={{ background: "#5DCAA5", color: "#08362A" }}>
            Book a room
          </Link>
        </section>
      )}

      {upcoming.length > 0 && (
        <section aria-labelledby="upcoming-heading">
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-4">
            <h2 id="upcoming-heading" className="text-4xl font-bold tracking-tight">
              Coming up
            </h2>
            <nav aria-label="Event types" className="flex flex-wrap gap-2">
              <Link href="/events" className="rounded-full bg-text px-3.5 py-2 text-[15px] font-semibold text-white">
                All
              </Link>
              {categories.map((c) => (
                <Link
                  key={c}
                  href={`/events?category=${c}`}
                  className="rounded-full bg-surface px-3.5 py-2 text-[15px] hover:bg-border"
                >
                  {categoryLabel[c]}
                </Link>
              ))}
            </nav>
          </div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-5">
            {upcoming.map((event) => (
              <EventTicket key={event.id} event={event} />
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="rooms-heading">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-4">
          <h2 id="rooms-heading" className="text-4xl font-bold tracking-tight">
            {rooms.length === 5 ? "Five rooms" : "Rooms"} to play in
          </h2>
          <Link href="/rooms" className="font-semibold text-primary hover:underline">
            Book a room
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
          {rooms.map((room, i) => (
            <RoomCard key={room.id} room={room} status={statuses[i]} />
          ))}
        </div>
      </section>

      <TodayBoard showNames={Boolean(user)} />

      {!isPaid && (
        <section className="rounded-[20px] bg-primary px-8 text-white sm:px-14">
          <div className="flex flex-wrap items-center justify-between gap-8 py-14">
            <h2 className="max-w-[24ch] text-4xl font-bold leading-tight">
              {user ? "Pay 300 kr a year and start booking rooms." : "Members book rooms, join every event and pay 300 kr a year."}
            </h2>
            <Link href={user ? "/membership" : "/signup"} className="btn bg-white text-lg text-primary hover:bg-surface">
              {user ? "Pay membership" : "Join Stroll"}
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
