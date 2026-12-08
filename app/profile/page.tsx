import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/dal";
import { DeleteAccountForm, NameForm, PasswordForm } from "@/components/profile/ProfileForms";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireUser();

  return (
    <div className="max-w-xl space-y-12">
      <div>
        <Link href="/dashboard" className="text-[15px] text-muted hover:text-text hover:underline">
          My page
        </Link>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Profile</h1>
        <p className="mt-1 text-muted">Logged in as {user.email}</p>
      </div>

      <section className="space-y-4">
        <h2 className="text-xl font-bold">Name</h2>
        <NameForm name={user.name} />
      </section>

      <section className="space-y-4 border-t border-border pt-8">
        <h2 className="text-xl font-bold">Password</h2>
        <PasswordForm />
      </section>

      <section className="space-y-4 border-t border-border pt-8">
        <h2 className="text-xl font-bold">Delete account</h2>
        <p className="text-muted">
          This deletes your account, your bookings and your event sign-ups for good. It can&apos;t be undone.
        </p>
        <DeleteAccountForm />
      </section>
    </div>
  );
}
