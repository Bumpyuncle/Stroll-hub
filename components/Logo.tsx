import Link from "next/link";

// A plain wordmark. The dot is the club's green.
export default function Logo() {
  return (
    <Link href="/" className="text-2xl font-bold tracking-tight text-text" aria-label="Stroll – home">
      stroll<span className="text-primary">.</span>
    </Link>
  );
}
