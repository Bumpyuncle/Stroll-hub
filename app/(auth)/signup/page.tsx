import type { Metadata } from "next";
import { redirect } from "next/navigation";
import SignupForm from "@/components/auth/SignupForm";
import { getCurrentUser } from "@/lib/dal";

export const metadata: Metadata = { title: "Become a member" };

export default async function SignupPage() {
  if (await getCurrentUser()) redirect("/dashboard");

  return (
    <div className="card">
      <h1 className="text-2xl font-bold">Become a member</h1>
      <p className="mb-6 mt-1 text-muted">
        Create a free account. Paying members can also book rooms.
      </p>
      <SignupForm />
    </div>
  );
}
