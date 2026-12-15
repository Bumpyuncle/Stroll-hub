import type { RoomType } from "@/lib/generated/prisma/enums";

// Display name and colour class for each room type.
// The colours are defined in app/globals.css (--color-room-*).
export const roomTypeInfo: Record<RoomType, { label: string; bg: string; text: string; tint: string }> = {
  PC: { label: "PC", bg: "bg-room-pc", text: "text-room-pc", tint: "#E2E7F8" },
  CONSOLE: { label: "Console", bg: "bg-room-console", text: "text-room-console", tint: "#DDEFE8" },
  BOARD_GAMES: { label: "Board games", bg: "bg-room-board", text: "text-room-board", tint: "#F5EBD9" },
  LOUNGE: { label: "Lounge", bg: "bg-room-lounge", text: "text-room-lounge", tint: "#F1E3EE" },
};
