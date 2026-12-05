"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarClockIcon, InfoIcon, MapPinIcon, UserRoundIcon, ZapIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useProfile } from "@/lib/profile";
import type { Profile } from "@/lib/profile";
import { Badge } from "@/components/ui/badge";

const NAV = [
  { href: "/", label: "Мій день", icon: CalendarClockIcon },
  { href: "/points", label: "Точки", icon: MapPinIcon },
  { href: "/setup", label: "Профіль", icon: UserRoundIcon },
  { href: "/about", label: "Про сервіс", icon: InfoIcon },
] as const;

const LOCKED_HINT = "Спершу вкажіть адресу і групу";

/** "Мій день" needs a profile: without one the page only sends the user back to setup. */
export function isLocked(href: string, profile: Profile | null | undefined): boolean {
  return href === "/" && profile === null;
}

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2 font-semibold tracking-tight", className)} aria-label="LightSync, на головну">
      <span className="grid size-8 place-items-center rounded-xl bg-brand text-brand-foreground shadow-sm">
        <ZapIcon className="size-4.5" aria-hidden />
      </span>
      <span className="text-lg">
        Light<span className="text-muted-foreground">Sync</span>
      </span>
    </Link>
  );
}

export function AppShell({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  const pathname = usePathname() ?? "/";
  const profile = useProfile();

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Solid background: on a phone a translucent header shows blurred colour blobs of the content scrolling under it. */}
      <header className="sticky top-0 z-30 border-b bg-background">
        <div className={cn("mx-auto flex h-14 items-center justify-between gap-3 px-4", wide ? "max-w-6xl" : "max-w-3xl")}>
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Головна навігація">
            {NAV.map(({ href, label }) =>
              isLocked(href, profile) ? (
                <span
                  key={href}
                  role="link"
                  aria-disabled="true"
                  title={LOCKED_HINT}
                  className="cursor-not-allowed rounded-lg px-3 py-1.5 text-sm text-muted-foreground opacity-45"
                >
                  {label}
                </span>
              ) : (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                    isActive(pathname, href) && "bg-muted font-medium text-foreground",
                  )}
                >
                  {label}
                </Link>
              ),
            )}
          </nav>
          {profile ? (
            <Badge variant="outline" className="h-7 gap-1.5 px-2.5 text-xs md:hidden">
              <ZapIcon className="text-warning" aria-hidden />
              Черга {profile.homeQueue}
            </Badge>
          ) : null}
        </div>
      </header>

      <main className={cn("mx-auto w-full flex-1 px-4 pt-4 pb-28 md:pb-12", wide ? "max-w-6xl" : "max-w-3xl")}>{children}</main>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
        aria-label="Нижня навігація"
      >
        <ul className="mx-auto grid max-w-md grid-cols-4">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            if (isLocked(href, profile)) {
              return (
                <li key={href}>
                  <span
                    role="link"
                    aria-disabled="true"
                    title={LOCKED_HINT}
                    className="flex cursor-not-allowed flex-col items-center gap-0.5 py-2 text-[11px] text-muted-foreground opacity-45"
                  >
                    <span className="grid h-7 w-12 place-items-center rounded-full">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    {label}
                  </span>
                </li>
              );
            }
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex flex-col items-center gap-0.5 py-2 text-[11px] text-muted-foreground transition-colors",
                    active && "font-medium text-foreground",
                  )}
                >
                  <span className={cn("grid h-7 w-12 place-items-center rounded-full", active && "bg-brand/30")}>
                    <Icon className="size-5" aria-hidden />
                  </span>
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
