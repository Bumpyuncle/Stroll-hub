"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/dal";
import { Prisma } from "@/lib/generated/prisma/client";
import { categories } from "@/lib/events";
import { stockholmDate } from "@/lib/format";
import { buildDailySummary, sendToDiscord } from "@/lib/discord";
import { setBooleanSetting, SETTINGS } from "@/lib/settings";

export type AdminFormState = { error?: string; fieldErrors?: Record<string, string[] | undefined> } | undefined;

/* ---------- Members ---------- */

export async function setMembership(userId: string, status: "PAID" | "UNPAID") {
  await requireAdmin();
  const paidUntil = new Date();
  paidUntil.setFullYear(paidUntil.getFullYear() + 1);

  await prisma.user.update({
    where: { id: userId },
    data: status === "PAID" ? { membershipStatus: "PAID", paidUntil } : { membershipStatus: "UNPAID", paidUntil: null },
  });
  revalidatePath("/admin/members");
  revalidatePath("/admin");
}

export async function setRole(userId: string, role: "ADMIN" | "MEMBER") {
  const admin = await requireAdmin();
  // An admin can't remove their own admin role (so the club never loses its last admin by mistake).
  if (userId === admin.id) return;
  await prisma.user.update({ where: { id: userId }, data: { role } });
  revalidatePath("/admin/members");
}

/* ---------- Events ---------- */

const eventSchema = z
  .object({
    title: z.string().trim().min(3, "Title must be at least 3 characters").max(80),
    description: z.string().trim().min(10, "Write at least a sentence").max(2000),
    category: z.enum(categories as [string, ...string[]]),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
    startHour: z.coerce.number().int().min(0).max(23),
    endHour: z.coerce.number().int().min(1).max(24),
    capacity: z
      .string()
      .trim()
      .transform((v) => (v === "" ? null : Number(v)))
      .pipe(z.number().int().min(1, "At least 1 spot").max(500).nullable()),
    roomId: z.string().transform((v) => (v === "" ? null : v)),
  })
  .refine((d) => d.endHour > d.startHour, { message: "The event must end after it starts", path: ["endHour"] });

export async function saveEvent(eventId: string | null, _prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const admin = await requireAdmin();

  const parsed = eventSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const d = parsed.data;
  const startTime = stockholmDate(d.date, d.startHour);
  const endTime = stockholmDate(d.date, d.endHour);

  // Don't put an event in a room that members have already booked.
  if (d.roomId) {
    const clashes = await prisma.booking.count({
      where: { roomId: d.roomId, startTime: { lt: endTime }, endTime: { gt: startTime } },
    });
    if (clashes > 0) {
      return {
        error: `The room has ${clashes} member booking${clashes > 1 ? "s" : ""} at that time. Pick another time or room, or cancel the bookings first.`,
      };
    }
  }

  const data = {
    title: d.title,
    description: d.description,
    category: d.category as (typeof categories)[number],
    startTime,
    endTime,
    capacity: d.capacity,
    roomId: d.roomId,
  };

  if (eventId) {
    await prisma.event.update({ where: { id: eventId }, data });
  } else {
    await prisma.event.create({ data: { ...data, createdById: admin.id } });
  }

  revalidatePath("/events");
  revalidatePath("/admin/events");
  revalidatePath("/");
  redirect("/admin/events");
}

export async function deleteEvent(eventId: string) {
  await requireAdmin();
  await prisma.event.delete({ where: { id: eventId } });
  revalidatePath("/events");
  revalidatePath("/admin/events");
  revalidatePath("/");
  redirect("/admin/events");
}

/* ---------- Rooms ---------- */

const roomSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(40),
  description: z.string().trim().min(5, "Write a short description").max(300),
  type: z.enum(["PC", "CONSOLE", "BOARD_GAMES", "LOUNGE"]),
  capacity: z.coerce.number().int().min(1, "At least 1 person").max(200),
  isActive: z.preprocess((v) => v === "on", z.boolean()),
});

export async function saveRoom(roomId: string | null, _prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  await requireAdmin();

  const parsed = roomSchema.safeParse({
    ...Object.fromEntries(formData),
    isActive: formData.get("isActive"),
  });
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  try {
    if (roomId) {
      await prisma.room.update({ where: { id: roomId }, data: parsed.data });
    } else {
      await prisma.room.create({ data: parsed.data });
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { fieldErrors: { name: ["There is already a room with that name"] } };
    }
    throw error;
  }

  revalidatePath("/rooms");
  revalidatePath("/admin/rooms");
  revalidatePath("/");
  redirect("/admin/rooms");
}

/* ---------- Settings ---------- */

export async function setDiscordSummary(enabled: boolean) {
  await requireAdmin();
  await setBooleanSetting(SETTINGS.discordDailySummary, enabled);
  revalidatePath("/admin/settings");
}

export type SendResult = { ok?: boolean; error?: string } | undefined;

export async function sendSummaryNow(): Promise<SendResult> {
  await requireAdmin();
  const result = await sendToDiscord(await buildDailySummary());
  return result.ok ? { ok: true } : { error: result.error };
}
