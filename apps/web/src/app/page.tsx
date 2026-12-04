"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { DayScreen, DayScreenSkeleton } from "@/components/day/day-screen";
import { useProfile } from "@/lib/profile";

export default function HomePage() {
  const profile = useProfile();
  const router = useRouter();

  useEffect(() => {
    if (profile === null) router.replace("/setup");
  }, [profile, router]);

  return <AppShell>{profile ? <DayScreen profile={profile} /> : <DayScreenSkeleton />}</AppShell>;
}
