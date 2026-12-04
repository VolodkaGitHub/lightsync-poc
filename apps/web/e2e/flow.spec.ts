import { expect, test } from "@playwright/test";

// The scenario used in user tests: ПЗІП-11, вул. Шевченка, 120 (queue 1.1), Monday 2026-12-07.
const DAY = "2026-12-07";

test("a student sets up LightSync and sees the class at risk with a plan", async ({ page }) => {
  await page.goto(`/setup?date=${DAY}`);
  await page.getByLabel("Адреса у Львові").fill("Шевченка 120");
  await page.getByRole("button", { name: /вул\. Шевченка, 120/ }).click();
  await expect(page.getByText("Ваша черга відключень: 1.1")).toBeVisible();
  await page.getByRole("button", { name: "Далі" }).click();
  await page.getByRole("radio", { name: /ПЗІП-11/ }).click();
  await page.getByRole("button", { name: "Показати мій день" }).click();

  await page.goto(`/?date=${DAY}`);
  await expect(page.getByRole("heading", { name: "Понеділок, 7 грудня" })).toBeVisible();
  await expect(page.getByTestId("signal-body")).toContainText("збігається з відключенням 10:00-14:00");
  await expect(page.getByTestId("signal-body")).toContainText("Заряди ноутбук і павербанк до 09:30");
  await expect(page.locator('[data-testid="class-item"][data-at-risk="true"]')).toHaveCount(1);

  await page.getByRole("button", { name: "Що зробити заздалегідь?" }).click();
  await expect(page.getByRole("heading", { name: "План дій" })).toBeInViewport();
  await page.getByText("Заряди ноутбук і павербанк", { exact: true }).click();
  await expect(page.getByTestId("plan-progress")).toHaveText("1 з 5");

  await page.getByRole("tab", { name: /Вт/ }).click();
  await expect(page.getByRole("heading", { name: "Вівторок, 8 грудня" })).toBeVisible();
  await expect(page.getByText(/не перетинаються з відключеннями/)).toBeVisible();
});

test("a test session records the participant's steps", async ({ page, request }) => {
  const created = await request.post("/api/research/sessions", { data: { participant: "E2E", device: "desktop" } });
  expect(created.ok()).toBeTruthy();
  const session = await created.json();

  await page.goto(`/?session=${session.id}&date=${DAY}`);
  await page.waitForURL("**/setup");
  await page.getByLabel("Адреса у Львові").fill("Шевченка 120");
  await page.getByRole("button", { name: /вул\. Шевченка, 120/ }).click();
  await page.getByRole("button", { name: "Далі" }).click();
  await page.getByRole("radio", { name: /ПЗІП-11/ }).click();
  await page.getByRole("button", { name: "Показати мій день" }).click();
  await expect(page.getByTestId("signal-body")).toContainText("10:05");

  await expect
    .poll(async () => {
      const res = await request.get(`/api/research/sessions/${session.id}`);
      const body = await res.json();
      return body.events.map((e: { type: string }) => e.type);
    }, { timeout: 15_000 })
    .toEqual(expect.arrayContaining(["session_started", "address_selected", "setup_completed", "signal_viewed"]));

  // Keep the research data clean: pilot runs from tests are excluded from the analysis.
  await request.patch(`/api/research/sessions/${session.id}/exclude`, { data: { excluded: true } });
});

test("the about page shows healthy microservices", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByRole("list", { name: "Стан мікросервісів" }).getByText(/працює/)).toHaveCount(4);
});
