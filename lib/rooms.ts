import type { RoomType } from "@/lib/generated/prisma/enums";

// Display name and colour class for each room type.
// The colours are defined in app/globals.css (--color-room-*).
export const roomTypeInfo: Record<RoomType, { label: string; bg: string; text: string }> = {
  PC: { label: "PC", bg: "bg-room-pc", text: "text-room-pc" },
  CONSOLE: { label: "Console", bg: "bg-room-console", text: "text-room-console" },
  BOARD_GAMES: { label: "Board games", bg: "bg-room-board", text: "text-room-board" },
  LOUNGE: { label: "Lounge", bg: "bg-room-lounge", text: "text-room-lounge" },
};
