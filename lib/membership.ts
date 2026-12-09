import "server-only";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/lib/generated/prisma/client";
import { formatKronor } from "@/lib/stripe";
import { formatFullDate } from "@/lib/format";
import { receiptEmail, sendEmail } from "@/lib/email";

type PaidSession = {
  sessionId: string;
  userId: string;
  amount: number;
  currency: string;
};

// Activates (or extends) a membership after a successful Stripe payment.
// Both the success page and the Stripe webhook call this, often for the same
// payment, so it must be idempotent: the unique stripeSessionId makes sure
// one payment only ever adds one year.
export async function activateMembership({ sessionId, userId, amount, currency }: PaidSession, siteUrl: string) {
  try {
    const user = await prisma.$transaction(async (tx) => {
      await tx.payment.create({ data: { stripeSessionId: sessionId, userId, amount, currency } });

      const current = await tx.user.findUniqueOrThrow({ where: { id: userId } });
      // Paying early adds a year on top of the time that is left.
      const from = current.paidUntil && current.paidUntil > new Date() ? current.paidUntil : new Date();
      const paidUntil = new Date(from);
      paidUntil.setFullYear(paidUntil.getFullYear() + 1);

      return tx.user.update({ where: { id: userId }, data: { membershipStatus: "PAID", paidUntil } });
    });

    await sendEmail(
      user.email,
      "Receipt: Stroll membership",
      receiptEmail(user.name, formatKronor(amount), formatFullDate(user.paidUntil!), siteUrl),
    );
    return { activated: true };
  } catch (error) {
    // P2002 = this session was already saved (by the webhook or the success page).
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { activated: false };
    }
    throw error;
  }
}
