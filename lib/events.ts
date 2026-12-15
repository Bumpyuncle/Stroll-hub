import type { EventCategory } from "@/lib/generated/prisma/enums";

export const categoryLabel: Record<EventCategory, string> = {
  TOURNAMENT: "Tournament",
  LAN: "LAN",
  MEETUP: "Meetup",
  WORKSHOP: "Workshop",
};

// One colour per kind of event (the "ticket" header on the start page).
export const categoryColor: Record<EventCategory, string> = {
  TOURNAMENT: "#0F7B5F",
  LAN: "#3653C9",
  MEETUP: "#9A5B00",
  WORKSHOP: "#8A3F7A",
};

export const categories = Object.keys(categoryLabel) as EventCategory[];
