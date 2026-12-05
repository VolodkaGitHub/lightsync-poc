"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon, GraduationCapIcon, Loader2Icon, MapPinIcon, SearchIcon, ZapIcon } from "lucide-react";
import type { CityAddress, StudyGroup } from "@lightsync/contracts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { saveProfile } from "@/lib/profile";
import { track } from "@/lib/research";
import { cn } from "@/lib/utils";

const EXAMPLES = ["Шевченка 120", "Наукова 7", "Сихівська 20"];

function StepHeader({ step, title, hint }: { step: number; title: string; hint: string }) {
  return (
    <div className="space-y-1">
      <p className="text-sm font-medium text-muted-foreground">Крок {step} із 2</p>
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      <p className="text-sm text-muted-foreground">{hint}</p>
    </div>
  );
}

export function AddressStep({ onSelect }: { onSelect: (address: CityAddress) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CityAddress[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<CityAddress | null>(null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      setLoading(true);
      setError(null);
      track("address_searched", { length: q.length });
      api
        .searchAddresses(q)
        .then((found) => {
          if (!cancelled) setResults(found);
        })
        .catch((e: Error) => {
          if (!cancelled) setError(e.message);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const choose = (address: CityAddress) => {
    setSelected(address);
    track("address_selected", { queue: address.queue });
  };

  return (
    <div className="space-y-5">
      <StepHeader
        step={1}
        title="Де ви будете під час онлайн-пар?"
        hint="За адресою LightSync визначить вашу чергу відключень. Зберігається лише черга, не адреса."
      />
      <div className="space-y-2">
        <Label htmlFor="address">Адреса у Львові</Label>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            id="address"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelected(null);
            }}
            placeholder="Вулиця і номер будинку"
            autoComplete="off"
            className="h-11 pl-9 text-base"
          />
          {loading ? (
            <Loader2Icon className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground" aria-label="Пошук" />
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">
          Демо-адреси, наприклад:{" "}
          {EXAMPLES.map((example, i) => (
            <span key={example}>
              <button type="button" className="underline underline-offset-4" onClick={() => setQuery(example)}>
                {example}
              </button>
              {i < EXAMPLES.length - 1 ? ", " : ""}
            </span>
          ))}
        </p>
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      {results.length > 0 && !selected ? (
        <ul className="divide-y rounded-xl border bg-card" aria-label="Знайдені адреси">
          {results.map((a) => (
            <li key={a.id}>
              <button type="button" className="flex w-full items-center gap-3 p-3 text-left hover:bg-muted/60" onClick={() => choose(a)}>
                <MapPinIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{a.label}</span>
                  <span className="block text-xs text-muted-foreground">
                    {a.note ?? `${a.district} район`}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {query.trim().length >= 2 && !loading && results.length === 0 && !error ? (
        <p className="rounded-xl border border-dashed p-3 text-sm text-muted-foreground">
          Адресу не знайдено в демо-даних. Спробуйте іншу вулицю.
        </p>
      ) : null}

      {selected ? (
        <div className="space-y-4 rounded-xl border border-brand/60 bg-brand/15 p-4">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand text-brand-foreground">
              <ZapIcon className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">{selected.label}</p>
              <p className="text-lg font-semibold">Ваша черга відключень: {selected.queue}</p>
            </div>
          </div>
          <Button size="lg" className="h-11 w-full text-base" onClick={() => onSelect(selected)}>
            Далі
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function GroupStep({ onSelect, onBack }: { onSelect: (group: StudyGroup) => void; onBack: () => void }) {
  const [groups, setGroups] = useState<StudyGroup[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    api
      .groups()
      .then(setGroups)
      .catch((e: Error) => setError(e.message));
  }, []);

  const group = groups?.find((g) => g.id === selected) ?? null;

  return (
    <div className="space-y-5">
      <StepHeader step={2} title="Ваша група" hint="LightSync підтягне розклад пар групи й зіставить його з графіком відключень." />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {!groups && !error ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2Icon className="size-4 animate-spin" aria-hidden /> Завантаження груп
        </p>
      ) : null}
      <div role="radiogroup" aria-label="Група" className="grid gap-2">
        {groups?.map((g) => {
          const active = g.id === selected;
          return (
            <button
              key={g.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => {
                setSelected(g.id);
                track("group_selected", { group: g.id });
              }}
              // min-w-0: a grid item is at least as wide as its unbroken text, so without it the
              // one-line campus label pushed the card past a phone screen instead of ending in "...".
              className={cn(
                "flex min-w-0 items-center gap-3 rounded-xl border bg-card p-3.5 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                active ? "border-primary ring-1 ring-primary" : "hover:bg-muted/60",
              )}
            >
              <GraduationCapIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{g.name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {g.university} · {g.campusLabel}
                </span>
              </span>
              {active ? <CheckIcon className="size-5 shrink-0 text-primary" aria-hidden /> : null}
            </button>
          );
        })}
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="lg" className="h-11" onClick={onBack}>
          Назад
        </Button>
        <Button size="lg" className="h-11 flex-1 text-base" disabled={!group} onClick={() => group && onSelect(group)}>
          Показати мій день
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">Розклад зразковий, а не офіційний розклад групи.</p>
    </div>
  );
}

export function SetupFlow() {
  const router = useRouter();
  const [address, setAddress] = useState<CityAddress | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (!started.current) {
      started.current = true;
      track("setup_started");
    }
  }, []);

  if (!address) return <AddressStep onSelect={setAddress} />;

  return (
    <GroupStep
      onBack={() => setAddress(null)}
      onSelect={(group) => {
        saveProfile({
          homeAddressId: address.id,
          homeLabel: address.label,
          homeQueue: address.queue,
          homeLat: address.lat,
          homeLng: address.lng,
          groupId: group.id,
          groupName: group.name,
          formatOverrides: {},
          simulateAlert: false,
          createdAt: new Date().toISOString(),
        });
        track("setup_completed", { queue: address.queue, group: group.id });
        router.push("/");
      }}
    />
  );
}
