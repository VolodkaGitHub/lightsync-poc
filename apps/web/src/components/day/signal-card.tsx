import { BellRingIcon, CircleCheckIcon, ZapIcon } from "lucide-react";
import type { SignalPreview } from "@lightsync/contracts";
import { NoBreakTimes } from "@/components/no-break-times";
import { cn } from "@/lib/utils";

export function signalTimeLabel(signal: SignalPreview): string {
  return signal.sendDay === "previous" ? `напередодні о ${signal.sendAt}` : `о ${signal.sendAt}`;
}

/** Preview of the push notification LightSync would send 2-3 hours before the risk. */
export function SignalCard({ signal, className }: { signal: SignalPreview | null; className?: string }) {
  if (!signal) {
    return (
      <section
        aria-label="Сигнал LightSync"
        className={cn("flex items-start gap-3 rounded-2xl border border-success/30 bg-success/10 p-4", className)}
      >
        <CircleCheckIcon className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
        <div>
          <p className="font-medium">Пари цього дня не перетинаються з відключеннями</p>
          <p className="mt-1 text-sm text-muted-foreground">Сигналу не буде. Якщо графік зміниться, LightSync попередить заздалегідь.</p>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Сигнал LightSync" className={cn("space-y-2", className)}>
      <div className="rounded-2xl bg-primary p-4 text-primary-foreground shadow-lg shadow-primary/20">
        <div className="flex items-center gap-2 text-xs opacity-80">
          <span className="grid size-5 place-items-center rounded-md bg-brand text-brand-foreground">
            <ZapIcon className="size-3.5" aria-hidden />
          </span>
          <span className="font-medium">LightSync</span>
          <span aria-hidden>·</span>
          <span>{signalTimeLabel(signal)}</span>
        </div>
        <p className="mt-2 text-base font-semibold">{signal.title}</p>
        <p className="mt-1 text-[15px] leading-snug" data-testid="signal-body">
          <NoBreakTimes text={signal.body} />
        </p>
      </div>
      <p className="flex items-center gap-1.5 px-1 text-xs text-muted-foreground">
        <BellRingIcon className="size-3.5" aria-hidden />
        Так виглядатиме сповіщення: воно прийде {signalTimeLabel(signal)}, заздалегідь до ризику.
      </p>
    </section>
  );
}
