"use client";

import Link from "next/link";
import { useActionState } from "react";
import { updateEventSignup } from "@/app/actions/events";

type Props = {
  eventId: string;
  loggedIn: boolean;
  signedUp: boolean;
  isFull: boolean;
  hasEnded: boolean;
};

export default function EventSignup({ eventId, loggedIn, signedUp, isFull, hasEnded }: Props) {
  const [state, action, pending] = useActionState(updateEventSignup.bind(null, eventId), undefined);

  if (hasEnded) {
    return <p className="text-muted">This event has ended.</p>;
  }

  if (!loggedIn) {
    return (
      <div>
        <Link href="/login" className="btn-primary w-full">
          Log in to sign up
        </Link>
        <p className="mt-2 text-sm text-muted">
          No account?{" "}
          <Link href="/signup" className="font-semibold text-primary hover:underline">
            Become a member
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-3">
      {signedUp ? (
        <>
          {!state?.success && <p className="font-semibold text-primary">You&apos;re signed up.</p>}
          <button type="submit" name="intent" value="cancel" disabled={pending} className="btn-danger w-full">
            {pending ? "Cancelling..." : "Cancel my spot"}
          </button>
        </>
      ) : (
        <button type="submit" name="intent" value="signup" disabled={pending || isFull} className="btn-primary w-full">
          {isFull ? "Event is full" : pending ? "Signing up..." : "Sign up"}
        </button>
      )}

      {state?.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      {state?.success && !pending && (
        <p role="status" className="text-sm text-success">
          {state.success}
        </p>
      )}
    </form>
  );
}
