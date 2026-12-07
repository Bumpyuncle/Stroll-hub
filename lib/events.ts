import type { EventCategory } from "@/lib/generated/prisma/enums";

export const categoryLabel: Record<EventCategory, string> = {
  TOURNAMENT: "Tournament",
  LAN: "LAN",
  MEETUP: "Meetup",
  WORKSHOP: "Workshop",
};

export const categories = Object.keys(categoryLabel) as EventCategory[];
