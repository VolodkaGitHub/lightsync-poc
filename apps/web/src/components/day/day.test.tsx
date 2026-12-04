import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { plan, profile, week } from "@/test/fixtures";
import { ActionChecklist } from "./action-checklist";
import { ClassList } from "./class-list";
import { DayBar } from "./day-bar";
import { DayScreen } from "./day-screen";
import { SignalCard, signalTimeLabel } from "./signal-card";
import { WeekStrip } from "./week-strip";

vi.mock("@/lib/api", () => ({
  api: {
    plan: vi.fn(async () => plan),
    week: vi.fn(async () => week),
  },
}));

describe("SignalCard", () => {
  it("shows the push preview with time and action", () => {
    render(<SignalCard signal={plan.signal} />);
    expect(screen.getByText("Пара під загрозою")).toBeInTheDocument();
    expect(screen.getByTestId("signal-body")).toHaveTextContent("до 09:30");
    expect(screen.getAllByText(/о 07:00/).length).toBeGreaterThan(0);
  });

  it("says when there is nothing to worry about", () => {
    render(<SignalCard signal={null} />);
    expect(screen.getByText(/не перетинаються з відключеннями/)).toBeInTheDocument();
  });

  it("labels evening-before signals", () => {
    expect(signalTimeLabel({ sendAt: "21:00", sendDay: "previous", title: "", body: "" })).toBe("напередодні о 21:00");
  });
});

describe("ClassList", () => {
  it("marks classes at risk and opens the plan", async () => {
    const onOpen = vi.fn();
    render(<ClassList classes={plan.classes} conflicts={plan.conflicts} onOpenPlan={onOpen} />);
    const items = screen.getAllByTestId("class-item");
    expect(items.map((i) => i.dataset.atRisk)).toEqual(["false", "true", "false"]);
    expect(within(items[1]).getByText("Критично")).toBeInTheDocument();
    expect(within(items[2]).getByText(/у корпусі, ауд. 211 ГК/)).toBeInTheDocument();
    await userEvent.click(within(items[1]).getByRole("button", { name: "Що зробити заздалегідь?" }));
    expect(onOpen).toHaveBeenCalledWith(plan.conflicts[0]);
  });

  it("handles a day without classes", () => {
    render(<ClassList classes={[]} conflicts={[]} onOpenPlan={() => undefined} />);
    expect(screen.getByText("Цього дня пар немає.")).toBeInTheDocument();
  });
});

describe("ActionChecklist", () => {
  it("tracks progress and remembers it per day", async () => {
    const { unmount } = render(<ActionChecklist date="2026-12-07" actions={plan.actions} />);
    expect(screen.getByTestId("plan-progress")).toHaveTextContent("0 з 2");
    await userEvent.click(screen.getByText("Заряди ноутбук і павербанк"));
    expect(screen.getByTestId("plan-progress")).toHaveTextContent("1 з 2");
    expect(screen.getByText("до 09:30")).toBeInTheDocument();
    unmount();
    render(<ActionChecklist date="2026-12-07" actions={plan.actions} />);
    expect(screen.getByTestId("plan-progress")).toHaveTextContent("1 з 2");
  });

  it("reveals the teacher message", async () => {
    render(<ActionChecklist date="2026-12-07" actions={plan.actions} />);
    await userEvent.click(screen.getByRole("button", { name: "Показати шаблон повідомлення" }));
    expect(screen.getByTestId("teacher-message")).toHaveTextContent("Я з групи ПЗІП-11");
  });
});

describe("WeekStrip and DayBar", () => {
  it("shows conflicts per day and switches days", async () => {
    const onSelect = vi.fn();
    render(<WeekStrip days={week} selected="2026-12-07" onSelect={onSelect} />);
    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(5);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(tabs[2]).toHaveAccessibleName(/2 пари під загрозою/);
    await userEvent.click(tabs[1]);
    expect(onSelect).toHaveBeenCalledWith("2026-12-08");
  });

  it("draws outages and classes on the day bar", () => {
    const { container } = render(
      <DayBar classes={plan.classes} home={plan.outages.home} campus={plan.outages.campus} conflicts={plan.conflicts} homeQueue="1.1" campusQueue="2.1" />,
    );
    expect(container.querySelectorAll('[title^="Немає світла"]')).toHaveLength(1); // 00:00-02:00 is outside 07:00-22:00
    expect(container.querySelectorAll(".bg-destructive")).toHaveLength(2); // the risky class + legend
  });
});

describe("DayScreen", () => {
  it("loads the plan and the week for the profile", async () => {
    render(<DayScreen profile={profile} />);
    expect(await screen.findByText("Понеділок, 7 грудня")).toBeInTheDocument();
    expect(screen.getByTestId("signal-body")).toHaveTextContent("Заряди ноутбук і павербанк до 09:30");
    expect(screen.getByText("1 пара під загрозою")).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByRole("tab")).toHaveLength(5));
    expect(screen.getByRole("heading", { name: "План дій" })).toBeInTheDocument();
    expect(screen.getByText("Пункт незламності на Шевченка")).toBeInTheDocument();
  });
});
