// Takes screenshots of the main flow on a phone-sized viewport (for the POC report and visual checks).
// Usage: node e2e/screenshots.mjs <outDir> [baseUrl]
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { chromium, devices } from '@playwright/test';

const out = path.resolve(process.argv[2] ?? 'screenshots');
const base = process.argv[3] ?? 'http://127.0.0.1:3000';
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'msedge' });
const phone = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2, locale: 'uk-UA' });
const page = await phone.newPage();
const shot = (name, opts = {}) => page.screenshot({ path: path.join(out, `${name}.png`), ...opts });

await page.goto(`${base}/setup`);
await page.getByLabel('Адреса у Львові').waitFor();
await shot('01-setup-address');
await page.getByLabel('Адреса у Львові').fill('Шевченка 120');
await page.getByRole('button', { name: /вул\. Шевченка, 120/ }).click();
await shot('02-setup-queue');
await page.getByRole('button', { name: 'Далі' }).click();
await page.getByRole('radio', { name: /ПЗІП-11/ }).click();
await shot('03-setup-group');
await page.getByRole('button', { name: 'Показати мій день' }).click();
await page.getByTestId('signal-body').waitFor();
await page.waitForTimeout(400);
await shot('04-day-top');
await shot('05-day-full', { fullPage: true });
await page.getByRole('button', { name: 'Що зробити заздалегідь?' }).first().click();
await page.waitForTimeout(800);
await shot('06-plan');
await page.getByText('Заряди ноутбук і павербанк', { exact: true }).click();
await page.getByRole('button', { name: 'Показати шаблон повідомлення' }).click();
await page.waitForTimeout(300);
await shot('07-plan-progress');
await page.goto(`${base}/points?focus=pt-shevchenka`);
await page.getByTestId('point-item').first().waitFor();
await page.waitForTimeout(2500);
await shot('08-points');

const desktop = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, locale: 'uk-UA' });
const dpage = await desktop.newPage();
await dpage.goto(`${base}/research`);
await dpage.getByText('Журнал сесій').waitFor();
await dpage.waitForTimeout(800);
await dpage.screenshot({ path: path.join(out, '09-research.png'), fullPage: true });
await dpage.goto(`${base}/about`);
await dpage.getByText('Стан', { exact: false }).first().waitFor({ timeout: 2000 }).catch(() => undefined);
await dpage.waitForTimeout(800);
await dpage.screenshot({ path: path.join(out, '10-about.png'), fullPage: true });

await browser.close();
console.log(`screenshots saved to ${out}`);
