"use client";

import { useState } from "react";
import Link from "next/link";
import { RotateCcwIcon } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { SetupFlow } from "@/components/setup/setup-flow";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { clearProfile, updateProfile, useProfile } from "@/lib/profile";

export default function SetupPage() {
  const profile = useProfile();
  const [editing, setEditing] = useState(false);

  if (profile === undefined) {
    return (
      <AppShell>
        <Skeleton className="h-40 w-full" />
      </AppShell>
    );
  }

  if (profile === null || editing) {
    return (
      <AppShell>
        <SetupFlow />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-4">
        <h1 className="text-xl font-semibold tracking-tight">Профіль</h1>
        <Card>
          <CardHeader>
            <CardTitle>Ваші налаштування</CardTitle>
            <CardDescription>Зберігаються лише на цьому пристрої.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <dl className="grid grid-cols-[7rem_1fr] gap-y-2">
              <dt className="text-muted-foreground">Адреса</dt>
              <dd>{profile.homeLabel}</dd>
              <dt className="text-muted-foreground">Черга</dt>
              <dd>{profile.homeQueue}</dd>
              <dt className="text-muted-foreground">Група</dt>
              <dd>{profile.groupName}</dd>
            </dl>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditing(true)}>
                Змінити адресу або групу
              </Button>
              <Link href="/" className={buttonVariants({ variant: "default" })}>
                До мого дня
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Демонстрація</CardTitle>
            <CardDescription>Для показу POC: додати симульовану повітряну тривогу 11:40-12:25.</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-3">
            <Label htmlFor="simulate-alert">Симулювати тривогу</Label>
            <Switch id="simulate-alert" checked={profile.simulateAlert} onCheckedChange={(value) => updateProfile({ simulateAlert: value })} />
          </CardContent>
        </Card>

        <Button variant="ghost" className="text-destructive" onClick={() => clearProfile()}>
          <RotateCcwIcon aria-hidden /> Скинути профіль
        </Button>
      </div>
    </AppShell>
  );
}
