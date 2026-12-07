import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto mt-16 max-w-md text-center">
      <p className="text-6xl font-extrabold text-primary">404</p>
      <h1 className="mt-4 text-2xl font-bold">Page not found</h1>
      <p className="mt-2 text-muted">This page doesn&apos;t exist (yet).</p>
      <Link href="/" className="btn-primary mt-6">
        Back to start
      </Link>
    </div>
  );
}
