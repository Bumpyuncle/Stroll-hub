"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/dal";
import { promoteWaitlist } from "@/lib/waitlist";
import { Prisma } from "@/lib/generated/prisma/client";

export type ActionResult = { error?: string; success?: string } | undefined;

function refresh(eventId: string) {
  revalidatePath(`/events/${eventId}`);
  revalidatePath("/events");
  revalidatePath("/dashboard");
  revalidatePath("/");
}

async function signUp(eventId: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) return { error: "This event no longer exists." };
  if (event.endTime < new Date()) return { error: "This event has already ended." };

  let status: "CONFIRMED" | "WAITLISTED" = "CONFIRMED";
  let position = 0;

  try {
    // Count and insert in one serializable transaction, so two people
    // can't take the last spot at the same time.
    await prisma.$transaction(
      async (tx) => {
        const confirmed = await tx.eventRegistration.count({ where: { eventId, status: "CONFIRMED" } });
        if (event.capacity !== null && confirmed >= event.capacity) {
          status = "WAITLISTED";
          position = (await tx.eventRegistration.count({ where: { eventId, status: "WAITLISTED" } })) + 1;
        }
        await tx.eventRegistration.create({ data: { userId: user.id, eventId, status } });
      },
      { isolationLevel: "Serializable" },
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") return { error: "You are already signed up." };
      if (error.code === "P2034") return { error: "Many people signed up at once. Try again." };
    }
    throw error;
  }

  refresh(eventId);
  return status === "CONFIRMED"
    ? { success: "You're signed up. See you there!" }
    : { success: `The event is full, so you're on the waitlist as number ${position}. You get a spot automatically if someone cancels.` };
}

async function cancel(eventId: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const removed = await prisma.$transaction(
    async (tx) => {
      const { count } = await tx.eventRegistration.deleteMany({ where: { userId: user.id, eventId } });
      // A spot may have opened up: give it to the first person on the waitlist.
      if (count > 0) await promoteWaitlist(tx, eventId);
      return count;
    },
    { isolationLevel: "Serializable" },
  );
  if (removed === 0) return { error: "You weren't signed up for this event." };

  refresh(eventId);
  return { success: "Done. You're no longer signed up." };
}

// One action for the sign-up form. The button that was clicked
// sends intent=signup or intent=cancel.
export async function updateEventSignup(eventId: string, _prev: ActionResult, formData: FormData): Promise<ActionResult> {
  return formData.get("intent") === "cancel" ? cancel(eventId) : signUp(eventId);
}
