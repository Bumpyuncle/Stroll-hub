import Link from "next/link";
import AutoRefresh from "@/components/AutoRefresh";
import { getCurrentUser } from "@/lib/dal";
import { CLOSE_HOUR, OPEN_HOUR } from "@/lib/rules";
import TodayBoard from "@/components/home/TodayBoard";
import UpcomingEvents from "@/components/home/UpcomingEvents";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const [user, query] = await Promise.all([getCurrentUser(), searchParams]);

  return (
    <div className="space-y-14">
      {query.deleted === "1" && (
        <p role="status" className="rounded-md bg-surface px-4 py-3">
          Your account and all your data have been deleted.
        </p>
      )}
      <section className="grid gap-8 md:grid-cols-[1fr_20rem] md:items-end">
        <div>
          <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">Stroll Gaming Association</h1>
          <p className="mt-4 max-w-[60ch] text-lg text-muted">
            We have PCs, consoles, a board game room and a stream studio. Members book a room here, sign up for
            tournaments and LAN nights, and get a summary of the day on our Discord every morning.
          </p>
        </div>

        <div className="rounded-lg bg-surface p-5">
          <p className="font-semibold">
            Open today {String(OPEN_HOUR).padStart(2, "0")}:00–{CLOSE_HOUR}:00
          </p>
          {user ? (
            <>
              <p className="mt-1 text-sm text-muted">
                {user.membershipStatus === "PAID"
                  ? "Your membership is paid. You can book rooms."
                  : "Your membership isn't paid yet. Pay it on your membership page to book rooms."}
              </p>
              <Link href="/rooms" className="btn-primary mt-4 w-full">
                Book a room
              </Link>
            </>
          ) : (
            <>
              <p className="mt-1 text-sm text-muted">Creating an account is free. Paying members can book rooms.</p>
              <div className="mt-4 flex gap-2">
                <Link href="/signup" className="btn-primary flex-1">
                  Become a member
                </Link>
                <Link href="/login" className="btn-secondary">
                  Log in
                </Link>
              </div>
            </>
          )}
        </div>
      </section>

      <AutoRefresh seconds={30} />
      <TodayBoard showNames={Boolean(user)} />

      <UpcomingEvents />
    </div>
  );
}
