import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginForm from "@/components/auth/LoginForm";
import { getCurrentUser } from "@/lib/dal";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getCurrentUser()) redirect("/dashboard");
  const { reset } = await searchParams;

  return (
    <div className="card">
      <h1 className="text-2xl font-bold">Log in</h1>
      <p className="mb-6 mt-1 text-muted">Log in to book rooms and sign up for events.</p>
      {reset === "1" && (
        <p role="status" className="mb-4 rounded-md bg-success/10 px-3 py-2 text-success">
          Your password is changed. Log in with the new one.
        </p>
      )}
      <LoginForm />
    </div>
  );
}
