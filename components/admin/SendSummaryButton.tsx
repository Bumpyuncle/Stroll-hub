"use client";

import { useActionState } from "react";
import { sendSummaryNow } from "@/app/actions/admin";

export default function SendSummaryButton({ disabled }: { disabled: boolean }) {
  const [state, action, pending] = useActionState(sendSummaryNow, undefined);

  return (
    <form action={action} className="space-y-2">
      <button type="submit" disabled={disabled || pending} className="btn-secondary">
        {pending ? "Sending..." : "Send today's summary now"}
      </button>
      {state?.ok && (
        <p role="status" className="text-sm text-success">
          Sent. Check the Discord channel.
        </p>
      )}
      {state?.error && (
        <p role="alert" className="text-sm text-danger">
          Couldn&apos;t send: {state.error}
        </p>
      )}
    </form>
  );
}
