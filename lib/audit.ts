import "server-only";
import { prisma } from "@/lib/prisma";

// Saves who did what in the admin area, shown under Admin > Log.
export async function logAction(actorId: string, action: string, details: string) {
  await prisma.auditLog.create({ data: { actorId, action, details } });
}
