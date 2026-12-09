"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/dal";
import { Prisma } from "@/lib/generated/prisma/client";
import { CLOSE_HOUR, MAX_BOOKING_HOURS, MAX_DAYS_AHEAD, OPEN_HOUR } from "@/lib/rules";
import { addDays, formatDate, formatTimeRange, stockholmDate, stockholmParts } from "@/lib/format";
import { logAction } from "@/lib/audit";

export type BookingResult = { error?: string } | undefined;

const bookingSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  startHour: z.coerce.number().int().min(OPEN_HOUR).max(CLOSE_HOUR - 1),
  hours: z.coerce.number().int().min(1).max(MAX_BOOKING_HOURS),
  note: z.string().trim().max(200).optional(),
});

function refresh(roomId: string) {
  revalidatePath(`/rooms/${roomId}`);
  revalidatePath("/rooms");
  revalidatePath("/bookings");
  revalidatePath("/dashboard");
  revalidatePath("/");
}

export async function createBooking(roomId: string, _prev: BookingResult, formData: FormData): Promise<BookingResult> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  // Rule: only paying members (and admins) can book.
  if (user.membershipStatus !== "PAID" && user.role !== "ADMIN") {
    return { error: "Only paying members can book rooms. Pay the fee on your membership page first." };
  }

  const parsed = bookingSchema.safeParse({
    date: formData.get("date"),
    startHour: formData.get("startHour"),
    hours: formData.get("hours"),
    note: formData.get("note") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }

  const { date, startHour, hours, note } = parsed.data;

  // Rule: the booking must end by closing time.
  if (startHour + hours > CLOSE_HOUR) {
    return { error: `The club closes at ${CLOSE_HOUR}:00. Choose a shorter time.` };
  }

  // Rule: not in the past, and at most 30 days ahead.
  const start = stockholmDate(date, startHour);
  const end = stockholmDate(date, startHour + hours);
  const today = stockholmParts(new Date()).dateKey;
  if (start <= new Date()) {
    return { error: "That time has already started or passed." };
  }
  if (date > addDays(today, MAX_DAYS_AHEAD)) {
    return { error: `You can book at most ${MAX_DAYS_AHEAD} days ahead.` };
  }

  const room = await prisma.room.findUnique({ where: { id: roomId } });
  if (!room || !room.isActive) return { error: "This room can't be booked right now." };

  let bookingId = "";
  try {
    // Check for overlaps and create the booking in ONE serializable transaction.
    // If two members try to book the same hour at the same time,
    // the database lets only one of them through.
    await prisma.$transaction(
      async (tx) => {
        const overlap = { startTime: { lt: end }, endTime: { gt: start } };

        const roomTaken = await tx.booking.count({ where: { roomId, ...overlap } });
        if (roomTaken > 0) throw new Error("ROOM_TAKEN");

        const eventInRoom = await tx.event.count({ where: { roomId, ...overlap } });
        if (eventInRoom > 0) throw new Error("EVENT_IN_ROOM");

        // Rule: a member can't be in two rooms at once.
        const userBusy = await tx.booking.count({ where: { userId: user.id, ...overlap } });
        if (userBusy > 0) throw new Error("USER_BUSY");

        const booking = await tx.booking.create({
          data: { roomId, userId: user.id, startTime: start, endTime: end, note },
        });
        bookingId = booking.id;
      },
      { isolationLevel: "Serializable" },
    );
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "ROOM_TAKEN") return { error: "Someone else has booked part of that time. Pick another time." };
      if (error.message === "EVENT_IN_ROOM") return { error: "There is an event in the room at that time." };
      if (error.message === "USER_BUSY") return { error: "You already have a booking at that time in another room." };
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      return { error: "Many people booked at once. Try again." };
    }
    // Last line of defence: the database constraint "booking_no_overlap"
    // (see prisma/migrations) refuses overlapping bookings in the same room.
    if (String(error).includes("booking_no_overlap") || String((error as { cause?: unknown })?.cause).includes("booking_no_overlap")) {
      return { error: "Someone else has booked part of that time. Pick another time." };
    }
    throw error;
  }

  refresh(roomId);
  // Go back to the same day and show a confirmation for this booking.
  redirect(`/rooms/${roomId}?date=${date}&booked=${bookingId}`);
}

export async function cancelBooking(bookingId: string): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking) return;

  // Members can cancel their own bookings. Admins can cancel any booking.
  const allowed = booking.userId === user.id || user.role === "ADMIN";
  if (!allowed || booking.endTime < new Date()) return;

  const deleted = await prisma.booking.delete({
    where: { id: bookingId },
    include: { room: { select: { name: true } }, user: { select: { name: true } } },
  });
  // Log it when an admin cancels someone else's booking.
  if (booking.userId !== user.id) {
    await logAction(
      user.id,
      "Cancelled booking",
      `${deleted.user.name}, ${deleted.room.name}, ${formatDate(deleted.startTime)} ${formatTimeRange(deleted.startTime, deleted.endTime)}`,
    );
  }
  refresh(booking.roomId);
  revalidatePath("/admin");
}
