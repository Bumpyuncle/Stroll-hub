import type { Metadata } from "next";
import { setDiscordSummary } from "@/app/actions/admin";
import { buildDailySummary } from "@/lib/discord";
import { getBooleanSetting, SETTINGS } from "@/lib/settings";
import SendSummaryButton from "@/components/admin/SendSummaryButton";

export const metadata: Metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  const [enabled, preview] = await Promise.all([
    getBooleanSetting(SETTINGS.discordDailySummary, true),
    buildDailySummary(),
  ]);
  const webhookSet = Boolean(process.env.DISCORD_WEBHOOK_URL);
  const embed = preview.embeds[0];

  return (
    <div className="grid gap-12 lg:grid-cols-2">
      <section className="space-y-6">
        <div>
          <h2 className="text-xl font-bold">Discord daily summary</h2>
          <p className="mt-1 max-w-[60ch] text-muted">
            Every morning between 07:00 and 08:00, Stroll Hub posts today&apos;s events, room bookings and free rooms to the
            club&apos;s Discord channel.
          </p>
        </div>

        <dl className="grid grid-cols-[9rem_1fr] gap-y-2 text-[15px]">
          <dt className="text-muted">Status</dt>
          <dd className={enabled ? "font-semibold text-success" : "font-semibold text-muted"}>{enabled ? "On" : "Off"}</dd>
          <dt className="text-muted">Discord webhook</dt>
          <dd className={webhookSet ? "" : "text-danger"}>{webhookSet ? "Connected" : "Missing DISCORD_WEBHOOK_URL"}</dd>
        </dl>

        <form action={setDiscordSummary.bind(null, !enabled)}>
          <button type="submit" className={enabled ? "btn-secondary" : "btn-primary"}>
            {enabled ? "Turn off daily summary" : "Turn on daily summary"}
          </button>
        </form>

        <SendSummaryButton disabled={!webhookSet} />
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">Preview of today&apos;s message</h2>
        <div className="rounded-md border-l-4 border-primary bg-surface p-4 text-[15px]">
          <p className="font-semibold">{embed.title}</p>
          <p className="mt-1 text-muted">{embed.description}</p>
          {embed.fields.map((field) => (
            <div key={field.name} className="mt-3">
              <p className="text-sm font-semibold">{field.name}</p>
              <p className="whitespace-pre-line">{field.value.replaceAll("**", "")}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
