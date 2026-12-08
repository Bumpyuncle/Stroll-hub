import "server-only";
import { prisma } from "@/lib/prisma";

// Feature switches that admins can change in the app (stored in the Setting table).
export const SETTINGS = {
  discordDailySummary: "discordDailySummary",
} as const;

export async function getBooleanSetting(key: string, fallback = false) {
  const row = await prisma.setting.findUnique({ where: { key } });
  return row ? row.value === "true" : fallback;
}

export async function setBooleanSetting(key: string, value: boolean) {
  await prisma.setting.upsert({
    where: { key },
    update: { value: String(value) },
    create: { key, value: String(value) },
  });
}
