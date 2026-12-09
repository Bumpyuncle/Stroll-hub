import type { Metadata } from "next";
import Link from "next/link";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { token } = await searchParams;

  return (
    <div className="card">
      <h1 className="text-2xl font-bold">Choose a new password</h1>
      {typeof token === "string" && token.length > 0 ? (
        <>
          <p className="mb-6 mt-1 text-muted">After saving, you log in with the new password.</p>
          <ResetPasswordForm token={token} />
        </>
      ) : (
        <p className="mt-2 text-muted">
          The link is missing a code.{" "}
          <Link href="/forgot-password" className="font-semibold text-primary hover:underline">
            Ask for a new link
          </Link>
        </p>
      )}
    </div>
  );
}
