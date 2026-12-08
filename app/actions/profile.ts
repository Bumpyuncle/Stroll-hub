"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/dal";
import { deleteSession } from "@/lib/session";
import { changePasswordSchema, profileSchema } from "@/lib/validation";

export type ProfileState =
  | { errors?: Record<string, string[] | undefined>; message?: string; success?: string }
  | undefined;

export async function updateProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };

  await prisma.user.update({ where: { id: user.id }, data: { name: parsed.data.name } });
  revalidatePath("/", "layout");
  return { success: "Your name is saved." };
}

export async function changePassword(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await requireUser();
  const parsed = changePasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };

  const row = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { passwordHash: true } });
  if (!(await bcrypt.compare(parsed.data.currentPassword, row.passwordHash))) {
    return { errors: { currentPassword: ["Wrong password"] } };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(parsed.data.newPassword, 10) },
  });
  return { success: "Your password is changed." };
}

// GDPR: members can delete their account and all their data themselves.
export async function deleteAccount(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await requireUser();

  if (formData.get("confirm") !== "DELETE") {
    return { errors: { confirm: ['Type DELETE in capital letters to confirm'] } };
  }

  const row = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { passwordHash: true } });
  if (!(await bcrypt.compare(String(formData.get("password") ?? ""), row.passwordHash))) {
    return { errors: { password: ["Wrong password"] } };
  }

  if (user.role === "ADMIN") {
    const admins = await prisma.user.count({ where: { role: "ADMIN" } });
    if (admins <= 1) {
      return { message: "You are the only admin. Make someone else admin before you delete your account." };
    }
  }

  // Bookings and event sign-ups are deleted with the user (onDelete: Cascade).
  // Events the user created and admin log entries stay, without the user's name.
  await prisma.user.delete({ where: { id: user.id } });
  await deleteSession();
  redirect("/?deleted=1");
}
