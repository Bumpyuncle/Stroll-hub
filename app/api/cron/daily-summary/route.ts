// Called by Vercel Cron once a day (see vercel.json).
// Posts today's events and bookings to the club's Discord.
import { buildDailySummary, sendToDiscord } from "@/lib/discord";
import { getBooleanSetting, SETTINGS } from "@/lib/settings";

export async function GET(request: Request) {
  // Only Vercel (which knows CRON_SECRET) may trigger this.
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  // Admins can switch the summary off in Admin > Settings.
  const enabled = await getBooleanSetting(SETTINGS.discordDailySummary, true);
  if (!enabled) {
    return Response.json({ ok: true, skipped: "Daily summary is turned off" });
  }

  const result = await sendToDiscord(await buildDailySummary());
  return Response.json(result, { status: result.ok ? 200 : 502 });
}
