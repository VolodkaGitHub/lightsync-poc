import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { profileStore } from "@/lib/profile";
import { SetupFlow } from "./setup-flow";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace: vi.fn() }) }));

vi.mock("@/lib/api", () => ({
  api: {
    searchAddresses: vi.fn(async (q: string) =>
      q.toLowerCase().includes("шевч")
        ? [{ id: "shevchenka-120", label: "вул. Шевченка, 120", district: "Шевченківський", queue: "1.1", lat: 49.85, lng: 23.97, tags: ["home"] }]
        : [],
    ),
    groups: vi.fn(async () => [
      { id: "pzip-11", name: "ПЗІП-11", university: "НУ «Львівська політехніка»", campusAddressId: "lpnu-main", campusLabel: "Головний корпус" },
    ]),
  },
}));

describe("SetupFlow", () => {
  it("goes from address to group and saves the profile", async () => {
    const user = userEvent.setup();
    render(<SetupFlow />);
    await user.type(screen.getByLabelText("Адреса у Львові"), "Шевченка 120");
    await user.click(await screen.findByRole("button", { name: /вул. Шевченка, 120/ }));
    expect(screen.getByText("Ваша черга відключень: 1.1")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Далі" }));

    const finish = screen.getByRole("button", { name: "Показати мій день" });
    expect(finish).toBeDisabled();
    await user.click(await screen.findByRole("radio", { name: /ПЗІП-11/ }));
    await user.click(finish);

    expect(profileStore.getSnapshot()).toMatchObject({ homeAddressId: "shevchenka-120", homeQueue: "1.1", groupId: "pzip-11", homeLat: 49.85 });
    expect(push).toHaveBeenCalledWith("/");
  });

  it("explains when an address is not in the demo data", async () => {
    const user = userEvent.setup();
    render(<SetupFlow />);
    await user.type(screen.getByLabelText("Адреса у Львові"), "Хрещатик 1");
    expect(await screen.findByText(/Адресу не знайдено/)).toBeInTheDocument();
  });

  it("fills the field from the examples", async () => {
    const user = userEvent.setup();
    render(<SetupFlow />);
    await user.click(screen.getByRole("button", { name: "Шевченка 120" }));
    expect(screen.getByLabelText("Адреса у Львові")).toHaveValue("Шевченка 120");
  });
});
