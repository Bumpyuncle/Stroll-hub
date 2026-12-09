// Registers the slash commands in your Discord server.
// Run once (and again after changing lib/discord-commands.ts):
//   npx tsx scripts/register-discord-commands.mts
import "dotenv/config";
import { discordCommands } from "../lib/discord-commands";

const appId = process.env.DISCORD_APPLICATION_ID;
const token = process.env.DISCORD_BOT_TOKEN;
const guildId = process.env.DISCORD_GUILD_ID; // server id: commands show up instantly there

if (!appId || !token || !guildId) {
  console.error("Set DISCORD_APPLICATION_ID, DISCORD_BOT_TOKEN and DISCORD_GUILD_ID in .env first.");
  process.exit(1);
}

const res = await fetch(`https://discord.com/api/v10/applications/${appId}/guilds/${guildId}/commands`, {
  method: "PUT",
  headers: { Authorization: `Bot ${token}`, "Content-Type": "application/json" },
  body: JSON.stringify(discordCommands),
});

if (res.ok) {
  console.log(`Registered: ${discordCommands.map((c) => `/${c.name}`).join(", ")}`);
} else {
  console.error(`Discord answered ${res.status}:`, await res.text());
  process.exit(1);
}
