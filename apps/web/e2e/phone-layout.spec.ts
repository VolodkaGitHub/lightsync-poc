import { expect, test, type Page } from "@playwright/test";

const DAY = "2026-12-07";

/**
 * Elements that stick out past the right edge of the screen. An element inside a parent that
 * clips or scrolls (the map, a wide table) is fine as long as that parent itself fits.
 */
function overflowing(page: Page) {
  return page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const clipped = (el: Element) => {
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        if (getComputedStyle(p).overflowX !== "visible" && p.getBoundingClientRect().right <= width + 1) return true;
      }
      return false;
    };
    return [...document.body.querySelectorAll("*")]
      .filter((el) => {
        const box = el.getBoundingClientRect();
        return box.width > 0 && box.right > width + 1 && !clipped(el);
      })
      .map((el) => `<${el.tagName.toLowerCase()}> ${(el.textContent ?? "").trim().slice(0, 60)}`);
  });
}

// The narrowest common phone width: long names, addresses and time ranges must wrap or end in "...".
test("every student screen fits a 360 px phone", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "phone layout only");
  await page.setViewportSize({ width: 360, height: 780 });

  await page.goto(`/setup?date=${DAY}`);
  await page.getByLabel("Адреса у Львові").fill("Шевченка 120");
  await expect(page.getByRole("button", { name: /вул\. Шевченка, 120/ })).toBeVisible();
  expect(await overflowing(page), "setup: found addresses").toEqual([]);
  await page.getByRole("button", { name: /вул\. Шевченка, 120/ }).click();
  expect(await overflowing(page), "setup: queue found").toEqual([]);

  await page.getByRole("button", { name: "Далі" }).click();
  await expect(page.getByRole("radio", { name: /ПЗІП-11/ })).toBeVisible();
  expect(await overflowing(page), "setup: groups").toEqual([]);
  await page.getByRole("radio", { name: /ПЗІП-11/ }).click();
  expect(await overflowing(page), "setup: group selected").toEqual([]);
  await page.getByRole("button", { name: "Показати мій день" }).click();

  await page.goto(`/?date=${DAY}`);
  await expect(page.getByTestId("signal-body")).toBeVisible();
  await page.getByRole("button", { name: "Що зробити заздалегідь?" }).click();
  await page.getByRole("button", { name: "Показати шаблон повідомлення" }).click();
  await expect(page.getByTestId("teacher-message")).toBeVisible();
  expect(await overflowing(page), "Monday with the plan and the message").toEqual([]);

  await page.getByRole("tab", { name: /^Ср/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: /середа/i })).toBeVisible();
  expect(await overflowing(page), "Wednesday with two conflicts").toEqual([]);

  await page.goto("/points");
  await expect(page.getByTestId("point-item").first()).toBeVisible();
  expect(await overflowing(page), "points").toEqual([]);

  await page.goto("/about");
  await expect(page.getByRole("list", { name: "Стан мікросервісів" })).toBeVisible();
  expect(await overflowing(page), "about").toEqual([]);
});
