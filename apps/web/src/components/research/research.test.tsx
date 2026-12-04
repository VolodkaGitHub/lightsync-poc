import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CriterionCard, participantLink, SuccessMark } from "./dashboard";
import { EVENT_LABEL, TASK_SCRIPT } from "./labels";
import { TriState } from "./session-detail";

describe("research UI", () => {
  it("builds participant links with an optional scenario day", () => {
    expect(participantLink("https://lightsync.app", "abc")).toBe("https://lightsync.app/?session=abc");
    expect(participantLink("https://lightsync.app", "abc", "2026-12-07")).toBe("https://lightsync.app/?session=abc&date=2026-12-07");
  });

  it("shows the criterion status", () => {
    const { rerender } = render(<CriterionCard summary={null} />);
    expect(screen.getByText("Потрібно щонайменше 3 оцінені сесії")).toBeInTheDocument();
    rerender(
      <CriterionCard
        summary={{ sessions: 5, evaluated: 5, successes: 4, requiredShare: 0.75, required: 4, met: true, medianTimeToSignalSec: 41, medianTimeToPlanSec: 75 }}
      />,
    );
    expect(screen.getByTestId("criterion-score")).toHaveTextContent("4 з 5");
    expect(screen.getByText("Критерій виконано")).toBeInTheDocument();
    expect(screen.getByText("1 хв 15 с")).toBeInTheDocument();
  });

  it("renders success marks", () => {
    render(
      <p>
        <SuccessMark value={true} /> <SuccessMark value={false} /> <SuccessMark value={null} />
      </p>,
    );
    expect(screen.getByText("так")).toBeInTheDocument();
    expect(screen.getByText("ні")).toBeInTheDocument();
  });

  it("switches tri-state answers", async () => {
    const onChange = vi.fn();
    render(<TriState label="Потрібна була підказка" value={null} onChange={onChange} />);
    await userEvent.click(screen.getByRole("radio", { name: "Ні" }));
    expect(onChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole("radio", { name: "-" })).toHaveAttribute("aria-checked", "true");
  });

  it("has Ukrainian labels for every event and a task without navigation hints", () => {
    expect(Object.keys(EVENT_LABEL)).toHaveLength(14);
    expect(TASK_SCRIPT.scenario).not.toMatch(/натисн|кнопк|вкладк/i);
  });
});
