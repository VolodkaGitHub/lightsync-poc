"use client";

import { useEffect } from "react";
import { flush, setDemoDate, startSession } from "@/lib/research";

/**
 * Picks up ?session=<id>[&date=YYYY-MM-DD] from a test link: starts tracking with a clean profile,
 * pins the scenario day and removes the parameters from the address bar. Sends pending events
 * when the tab is hidden.
 */
export function ResearchListener() {
  useEffect(() => {
    const url = new URL(window.location.href);
    const id = url.searchParams.get("session");
    if (id) {
      startSession(id);
      setDemoDate(url.searchParams.get("date"));
      url.searchParams.delete("session");
      url.searchParams.delete("date");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
      if (url.pathname === "/") window.location.replace("/setup");
    }
    const onHide = () => void flush(true);
    const onVisibility = () => {
      if (document.visibilityState === "hidden") onHide();
    };
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);
  return null;
}
