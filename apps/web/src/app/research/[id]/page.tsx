import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { SessionDetail } from "@/components/research/session-detail";

export const metadata: Metadata = { title: "Сесія тестування · LightSync" };

export default async function SessionPage({ params }: PageProps<"/research/[id]">) {
  const { id } = await params;
  return (
    <AppShell wide>
      <SessionDetail id={id} />
    </AppShell>
  );
}
