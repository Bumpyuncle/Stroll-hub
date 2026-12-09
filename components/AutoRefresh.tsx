"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Reloads the page's server data every `seconds` while the tab is visible,
// so the room board shows new bookings without a page reload.
// router.refresh() keeps scroll position and what the user has typed.
export default function AutoRefresh({ seconds = 30 }: { seconds?: number }) {
  const router = useRouter();

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const id = window.setInterval(tick, seconds * 1000);
    // Refresh right away when the user comes back to the tab.
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [router, seconds]);

  return null;
}
