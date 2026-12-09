"use client";

import Link from "next/link";
import { useActionState } from "react";
import { resetPassword } from "@/app/actions/password-reset";
import FormField from "@/components/FormField";

export default function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPassword, undefined);

  return (
    <form action={action} className="space-y-4">
      {state?.message && (
        <p role="alert" className="rounded-md bg-danger/5 px-3 py-2 text-sm text-danger">
          {state.message}{" "}
          <Link href="/forgot-password" className="font-semibold underline">
            Ask for a new link
          </Link>
        </p>
      )}
      <input type="hidden" name="token" value={token} />
      <FormField
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        placeholder="At least 8 characters, a letter and a number"
        errors={state?.errors?.password ?? state?.errors?.token}
      />
      <FormField
        label="Confirm new password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        errors={state?.errors?.confirmPassword}
      />
      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? "Saving..." : "Save new password"}
      </button>
    </form>
  );
}
