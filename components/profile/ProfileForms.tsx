"use client";

import { useActionState } from "react";
import { changePassword, deleteAccount, updateProfile } from "@/app/actions/profile";
import FormField from "@/components/FormField";

function Result({ state }: { state: { message?: string; success?: string } | undefined }) {
  if (state?.message) return <p role="alert" className="text-sm text-danger">{state.message}</p>;
  if (state?.success) return <p role="status" className="text-sm text-success">{state.success}</p>;
  return null;
}

export function NameForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState(updateProfile, undefined);
  return (
    <form action={action} className="space-y-4">
      <FormField label="Name" name="name" defaultValue={name} autoComplete="name" errors={state?.errors?.name} />
      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Saving..." : "Save name"}
      </button>
      <Result state={state} />
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, undefined);
  return (
    <form action={action} className="space-y-4">
      <FormField label="Current password" name="currentPassword" type="password" autoComplete="current-password" errors={state?.errors?.currentPassword} />
      <FormField label="New password" name="newPassword" type="password" autoComplete="new-password" placeholder="At least 8 characters, a letter and a number" errors={state?.errors?.newPassword} />
      <FormField label="Confirm new password" name="confirmPassword" type="password" autoComplete="new-password" errors={state?.errors?.confirmPassword} />
      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Saving..." : "Change password"}
      </button>
      <Result state={state} />
    </form>
  );
}

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState(deleteAccount, undefined);
  return (
    <form action={action} className="space-y-4">
      <FormField label="Your password" name="password" type="password" autoComplete="current-password" errors={state?.errors?.password} />
      <FormField label='Type "DELETE" to confirm' name="confirm" autoComplete="off" errors={state?.errors?.confirm} />
      <button type="submit" disabled={pending} className="btn-danger">
        {pending ? "Deleting..." : "Delete my account"}
      </button>
      <Result state={state} />
    </form>
  );
}
