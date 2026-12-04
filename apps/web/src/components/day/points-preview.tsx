import Link from "next/link";
import { ChevronRightIcon, PlugZapIcon } from "lucide-react";
import type { NearbyPoint } from "@lightsync/contracts";
import { buttonVariants } from "@/components/ui/button";
import { pointTypeLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

export function PointsPreview({ points }: { points: NearbyPoint[] }) {
  if (points.length === 0) return null;
  return (
    <div className="space-y-2">
      <ul className="divide-y rounded-xl border bg-card">
        {points.map((p) => (
          <li key={p.id}>
            <Link href={`/points?focus=${p.id}`} className="flex items-center gap-3 p-3 transition-colors hover:bg-muted/60">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand/25 text-brand-foreground dark:text-brand">
                <PlugZapIcon className="size-4.5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{p.name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {pointTypeLabel(p.type)} · {p.distanceKm} км, ~{p.walkMinutes} хв пішки · {p.opens}-{p.closes}
                </span>
              </span>
              <ChevronRightIcon className="size-4 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/points" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-full")}>
        Усі точки на мапі
      </Link>
    </div>
  );
}
