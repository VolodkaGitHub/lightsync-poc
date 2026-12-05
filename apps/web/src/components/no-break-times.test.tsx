import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NoBreakTimes } from "./no-break-times";

describe("NoBreakTimes", () => {
  it("keeps every time range on one line and the text unchanged", () => {
    const text = "Світла не буде 10:00-14:00, а в корпусі 8:00-12:00.";
    const { container } = render(
      <p>
        <NoBreakTimes text={text} />
      </p>,
    );
    expect(container.textContent).toBe(text);
    const ranges = [...container.querySelectorAll("span.whitespace-nowrap")].map((el) => el.textContent);
    expect(ranges).toEqual(["10:00-14:00", "8:00-12:00"]);
  });

  it("leaves text without ranges as it is", () => {
    const { container } = render(<NoBreakTimes text="Заряди ноутбук до 09:30" />);
    expect(container.innerHTML).toBe("Заряди ноутбук до 09:30");
  });
});
