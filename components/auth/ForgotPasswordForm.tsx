"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset } from "@/app/actions/password-reset";
import FormField from "@/components/FormField";

export default function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, undefined);

  if (state?.message) {
    return (
      <div className="space-y-4">
        <p role="status" className="rounded-md bg-success/10 px-3 py-2 text-success">
          {state.message}
        </p>
        <Link href="/login" className="btn-secondary w-full">
          Back to log in
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <FormField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={state?.values?.email}
        errors={state?.errors?.email}
      />
      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? "Sending..." : "Send reset link"}
      </button>
      <p className="text-center text-sm text-muted">
        <Link href="/login" className="text-primary hover:underline">
          Back to log in
        </Link>
      </p>
    </form>
  );
}
