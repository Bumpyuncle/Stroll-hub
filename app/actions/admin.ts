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
import { logAction } from "@/lib/audit";
import { promoteWaitlist } from "@/lib/waitlist";
import { deleteImage, uploadImage, UploadError } from "@/lib/uploads";

// Uploads a new photo if one was chosen, or removes the old one if asked.
// Returns undefined when the photo should stay as it is.
async function photoChange(formData: FormData, folder: "rooms" | "events", currentUrl: string | null) {
  const uploaded = await uploadImage(formData.get("image"), folder);
  if (uploaded) {
    await deleteImage(currentUrl);
    return uploaded;
  }
  if (formData.get("removeImage") === "on") {
    await deleteImage(currentUrl);
    return null;
  }
  return undefined;
}

export type AdminFormState = { error?: string; fieldErrors?: Record<string, string[] | undefined> } | undefined;

/* ---------- Members ---------- */

export async function setMembership(userId: string, status: "PAID" | "UNPAID") {
  const admin = await requireAdmin();
  const paidUntil = new Date();
  paidUntil.setFullYear(paidUntil.getFullYear() + 1);

  const member = await prisma.user.update({
    where: { id: userId },
    data: status === "PAID" ? { membershipStatus: "PAID", paidUntil } : { membershipStatus: "UNPAID", paidUntil: null },
  });
  await logAction(admin.id, status === "PAID" ? "Marked as paid" : "Marked as not paid", member.name);
  revalidatePath("/admin/members");
  revalidatePath("/admin");
}

export async function setRole(userId: string, role: "ADMIN" | "MEMBER") {
  const admin = await requireAdmin();
  // An admin can't remove their own admin role (so the club never loses its last admin by mistake).
  if (userId === admin.id) return;
  const member = await prisma.user.update({ where: { id: userId }, data: { role } });
  await logAction(admin.id, role === "ADMIN" ? "Made admin" : "Removed admin", member.name);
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

  const parsed = eventSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    category: formData.get("category"),
    date: formData.get("date"),
    startHour: formData.get("startHour"),
    endHour: formData.get("endHour"),
    capacity: formData.get("capacity") ?? "",
    roomId: formData.get("roomId") ?? "",
  });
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

  const current = eventId ? await prisma.event.findUnique({ where: { id: eventId }, select: { imageUrl: true } }) : null;
  let imageUrl: string | null | undefined;
  try {
    imageUrl = await photoChange(formData, "events", current?.imageUrl ?? null);
  } catch (error) {
    if (error instanceof UploadError) return { fieldErrors: { image: [error.message] } };
    throw error;
  }

  const data = {
    ...(imageUrl !== undefined ? { imageUrl } : {}),
    title: d.title,
    description: d.description,
    category: d.category as (typeof categories)[number],
    startTime,
    endTime,
    capacity: d.capacity,
    roomId: d.roomId,
  };

  if (eventId) {
    await prisma.$transaction(async (tx) => {
      await tx.event.update({ where: { id: eventId }, data });
      // If the admin added spots, people on the waitlist move up.
      await promoteWaitlist(tx, eventId);
    });
    await logAction(admin.id, "Edited event", d.title);
  } else {
    await prisma.event.create({ data: { ...data, createdById: admin.id } });
    await logAction(admin.id, "Created event", d.title);
  }

  revalidatePath("/events");
  revalidatePath("/admin/events");
  revalidatePath("/");
  redirect("/admin/events");
}

export async function deleteEvent(eventId: string) {
  const admin = await requireAdmin();
  const event = await prisma.event.delete({ where: { id: eventId } });
  await deleteImage(event.imageUrl);
  await logAction(admin.id, "Deleted event", event.title);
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
  const admin = await requireAdmin();

  const parsed = roomSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
    type: formData.get("type"),
    capacity: formData.get("capacity"),
    isActive: formData.get("isActive"),
  });
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const current = roomId ? await prisma.room.findUnique({ where: { id: roomId }, select: { imageUrl: true } }) : null;
  let imageUrl: string | null | undefined;
  try {
    imageUrl = await photoChange(formData, "rooms", current?.imageUrl ?? null);
  } catch (error) {
    if (error instanceof UploadError) return { fieldErrors: { image: [error.message] } };
    throw error;
  }
  const data = { ...parsed.data, ...(imageUrl !== undefined ? { imageUrl } : {}) };

  try {
    if (roomId) {
      await prisma.room.update({ where: { id: roomId }, data });
    } else {
      await prisma.room.create({ data });
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { fieldErrors: { name: ["There is already a room with that name"] } };
    }
    throw error;
  }
  await logAction(admin.id, roomId ? "Edited room" : "Created room", parsed.data.name);

  revalidatePath("/rooms");
  revalidatePath("/admin/rooms");
  revalidatePath("/");
  redirect("/admin/rooms");
}

/* ---------- Settings ---------- */

export async function setDiscordSummary(enabled: boolean) {
  const admin = await requireAdmin();
  await setBooleanSetting(SETTINGS.discordDailySummary, enabled);
  await logAction(admin.id, enabled ? "Turned on Discord summary" : "Turned off Discord summary", "Settings");
  revalidatePath("/admin/settings");
}

export type SendResult = { ok?: boolean; error?: string } | undefined;

export async function sendSummaryNow(): Promise<SendResult> {
  const admin = await requireAdmin();
  const result = await sendToDiscord(await buildDailySummary());
  if (result.ok) await logAction(admin.id, "Sent Discord summary", "Settings");
  return result.ok ? { ok: true } : { error: result.error };
}
