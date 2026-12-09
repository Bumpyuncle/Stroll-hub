// The slash commands Stroll Hub registers in Discord.
// Registered with: npx tsx scripts/register-discord-commands.mts
export const discordCommands = [
  { name: "today", description: "Today's events, room bookings and free rooms" },
  { name: "events", description: "The next events at the club" },
  { name: "free", description: "Which rooms are free right now" },
] as const;
