import Link from "next/link";
import Logo from "@/components/Logo";
import { getCurrentUser } from "@/lib/dal";
import { logout } from "@/app/actions/auth";

const linkClass = "rounded-md px-3 py-2 text-[15px] text-muted hover:bg-surface hover:text-text";

export default async function Navbar() {
  const user = await getCurrentUser();

  return (
    <header className="border-b border-border bg-white">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Logo />
          <div className="hidden items-center gap-1 sm:flex">
            <Link href="/events" className={linkClass}>
              Events
            </Link>
            <Link href="/rooms" className={linkClass}>
              Book a room
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {user ? (
            <>
              {user.role === "ADMIN" && (
                <Link href="/admin" className={linkClass}>
                  Admin
                </Link>
              )}
              <Link href="/dashboard" className={linkClass}>
                My page
              </Link>
              <form action={logout}>
                <button type="submit" className={linkClass}>
                  Log out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className={linkClass}>
                Log in
              </Link>
              <Link href="/signup" className="btn-primary ml-2">
                <span className="sm:hidden">Join</span>
                <span className="hidden sm:inline">Become a member</span>
              </Link>
            </>
          )}
        </div>
      </nav>
      {/* Mobile links */}
      <div className="flex gap-1 border-t border-border px-2 py-1 sm:hidden">
        <Link href="/events" className={linkClass}>
          Events
        </Link>
        <Link href="/rooms" className={linkClass}>
          Book a room
        </Link>
      </div>
    </header>
  );
}
