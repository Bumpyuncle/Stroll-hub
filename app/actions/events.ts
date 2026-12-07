"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/dal";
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

  try {
    // Count and insert in one serializable transaction, so two people
    // can't take the last spot at the same time.
    await prisma.$transaction(
      async (tx) => {
        const taken = await tx.eventRegistration.count({ where: { eventId } });
        if (event.capacity !== null && taken >= event.capacity) {
          throw new Error("EVENT_FULL");
        }
        await tx.eventRegistration.create({ data: { userId: user.id, eventId } });
      },
      { isolationLevel: "Serializable" },
    );
  } catch (error) {
    if (error instanceof Error && error.message === "EVENT_FULL") {
      return { error: "The event is full." };
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") return { error: "You are already signed up." };
      if (error.code === "P2034") return { error: "Many people signed up at once. Try again." };
    }
    throw error;
  }

  refresh(eventId);
  return { success: "You're signed up. See you there!" };
}

async function cancel(eventId: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { count } = await prisma.eventRegistration.deleteMany({
    where: { userId: user.id, eventId },
  });
  if (count === 0) return { error: "You weren't signed up for this event." };

  refresh(eventId);
  return { success: "Your spot is cancelled." };
}

// One action for the sign-up form. The button that was clicked
// sends intent=signup or intent=cancel.
export async function updateEventSignup(eventId: string, _prev: ActionResult, formData: FormData): Promise<ActionResult> {
  return formData.get("intent") === "cancel" ? cancel(eventId) : signUp(eventId);
}
