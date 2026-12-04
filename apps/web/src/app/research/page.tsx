import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { ResearchDashboard } from "@/components/research/dashboard";

export const metadata: Metadata = { title: "Тестування з користувачами · LightSync" };

export default function ResearchPage() {
  return (
    <AppShell wide>
      <ResearchDashboard />
    </AppShell>
  );
}
