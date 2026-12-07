import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginForm from "@/components/auth/LoginForm";
import { getCurrentUser } from "@/lib/dal";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/dashboard");

  return (
    <div className="card">
      <h1 className="text-2xl font-bold">Log in</h1>
      <p className="mb-6 mt-1 text-muted">Log in to book rooms and sign up for events.</p>
      <LoginForm />
    </div>
  );
}
