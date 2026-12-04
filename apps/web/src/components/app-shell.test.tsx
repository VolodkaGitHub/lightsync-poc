import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { saveProfile } from "@/lib/profile";
import { profile } from "@/test/fixtures";
import { AppShell, isLocked } from "./app-shell";

vi.mock("next/navigation", () => ({ usePathname: () => "/setup" }));

describe("AppShell navigation", () => {
  it("locks «Мій день» until the profile exists", () => {
    render(<AppShell>content</AppShell>);
    const locked = screen.getAllByText("Мій день").map((el) => el.closest("[aria-disabled]"));
    expect(locked).toHaveLength(2);
    for (const el of locked) {
      expect(el).toHaveAttribute("aria-disabled", "true");
      expect(el).not.toHaveAttribute("href");
    }
    expect(screen.getAllByText("Точки")[0].closest("a")).toHaveAttribute("href", "/points");
  });

  it("enables «Мій день» once the user is set up", () => {
    saveProfile(profile);
    render(<AppShell>content</AppShell>);
    for (const el of screen.getAllByText("Мій день")) expect(el.closest("a")).toHaveAttribute("href", "/");
    expect(screen.getByText("Черга 1.1")).toBeInTheDocument();
  });

  it("does not lock while the profile is still loading", () => {
    expect(isLocked("/", undefined)).toBe(false);
    expect(isLocked("/", null)).toBe(true);
    expect(isLocked("/points", null)).toBe(false);
  });
});
