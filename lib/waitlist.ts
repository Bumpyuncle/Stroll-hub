import "server-only";
import type { Prisma } from "@/lib/generated/prisma/client";

type Tx = Prisma.TransactionClient;

// Moves people from the waitlist into free spots, first come first served.
// Runs inside the same transaction as the change that freed the spots.
export async function promoteWaitlist(tx: Tx, eventId: string) {
  const event = await tx.event.findUnique({ where: { id: eventId }, select: { capacity: true } });
  if (!event) return 0;

  const confirmed = await tx.eventRegistration.count({ where: { eventId, status: "CONFIRMED" } });
  const freeSpots = event.capacity === null ? Infinity : event.capacity - confirmed;
  if (freeSpots <= 0) return 0;

  const next = await tx.eventRegistration.findMany({
    where: { eventId, status: "WAITLISTED" },
    orderBy: { createdAt: "asc" },
    take: Number.isFinite(freeSpots) ? freeSpots : undefined,
    select: { userId: true },
  });
  if (next.length === 0) return 0;

  await tx.eventRegistration.updateMany({
    where: { eventId, userId: { in: next.map((r) => r.userId) } },
    data: { status: "CONFIRMED" },
  });
  return next.length;
}
