"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { forgotPasswordSchema, resetPasswordSchema, type FormState } from "@/lib/validation";
import { createResetToken, hashToken, MAX_RESET_REQUESTS_PER_HOUR, RESET_TOKEN_MINUTES } from "@/lib/reset-tokens";
import { resetPasswordEmail, sendEmail } from "@/lib/email";
import { getSiteUrl } from "@/lib/site";

const SAME_ANSWER = "If there is an account with that email, we've sent a link to reset the password. Check your inbox.";

export async function requestPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values: { email: String(formData.get("email") ?? "") } };
  }

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });

  // Always the same answer, so nobody can find out which emails are registered.
  if (!user) return { message: SAME_ANSWER };

  // Max 3 links per hour, so nobody can flood someone's inbox.
  const recent = await prisma.passwordResetToken.count({
    where: { userId: user.id, createdAt: { gt: new Date(Date.now() - 60 * 60 * 1000) } },
  });
  if (recent >= MAX_RESET_REQUESTS_PER_HOUR) return { message: SAME_ANSWER };

  const { token, tokenHash } = createResetToken();
  await prisma.passwordResetToken.create({
    data: { tokenHash, userId: user.id, expiresAt: new Date(Date.now() + RESET_TOKEN_MINUTES * 60 * 1000) },
  });

  const link = `${await getSiteUrl()}/reset-password?token=${token}`;
  await sendEmail(user.email, "Reset your Stroll password", resetPasswordEmail(user.name, link, RESET_TOKEN_MINUTES));

  return { message: SAME_ANSWER };
}

export async function resetPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = resetPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };

  const row = await prisma.passwordResetToken.findUnique({ where: { tokenHash: hashToken(parsed.data.token) } });
  if (!row || row.usedAt || row.expiresAt < new Date()) {
    return { message: "This link has expired or has already been used. Ask for a new one." };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: row.userId },
      // A new password also lifts a login lock.
      data: { passwordHash, failedLoginAttempts: 0, lockedUntil: null },
    }),
    prisma.passwordResetToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
    // Older links for the same account stop working.
    prisma.passwordResetToken.deleteMany({ where: { userId: row.userId, usedAt: null } }),
  ]);

  redirect("/login?reset=1");
}
