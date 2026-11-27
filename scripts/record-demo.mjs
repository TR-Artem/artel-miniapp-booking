import { chromium } from "playwright";
import fs from "node:fs";

const BASE = process.env.BASE_URL || "https://artel-miniapp-booking.vercel.app";
const OUT = "docs/video";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
  recordVideo: { dir: OUT, size: { width: 390, height: 844 } },
});
const page = await context.newPage();
page.setDefaultTimeout(20000);

const wait = (ms) => page.waitForTimeout(ms);

try {
  await page.goto(`${BASE}/api/demo/login?next=/`, { waitUntil: "domcontentloaded" });
  await page.getByText(/Рады видеть/).waitFor();
  await wait(6000);
  await page.mouse.wheel(0, 220);
  await wait(2000);

  await page.locator('a[href="/services"]').first().click();
  await page.waitForURL("**/services");
  await page.getByText("Что сделаем?").waitFor();
  await wait(6000);

  await page.locator('a[href^="/booking?serviceId="]').first().click();
  await page.waitForURL("**/booking?**");
  await page.getByText("К кому и когда?").waitFor();
  await wait(6000);

  const slot = page.locator("button").filter({ hasText: /^\d{2}:\d{2}$/ }).first();
  await slot.scrollIntoViewIfNeeded();
  await wait(1500);
  await slot.click();
  await wait(2500);

  await page.getByRole("button", { name: /Продолжить/ }).click();
  await page.waitForURL("**/confirm?**");
  await page.getByText("Проверьте запись").waitFor();
  await wait(6000);

  await page.getByRole("button", { name: /Подтвердить запись/ }).click();
  await page.getByText("Вы записаны").waitFor({ timeout: 25000 });
  await wait(8000);
  await page.mouse.wheel(0, 240);
  await wait(4000);

  await page.getByRole("link", { name: "Мои записи" }).click();
  await page.waitForURL("**/me");
  await page.getByText("Предстоящие").waitFor();
  await wait(6000);
  await page.mouse.wheel(0, 320);
  await wait(4000);

  await wait(5000);
} catch (error) {
  console.error("Сценарий записи прерван:", error instanceof Error ? error.message : error);
}

await context.close();
await browser.close();

const files = fs
  .readdirSync(OUT)
  .filter((file) => file.endsWith(".webm"))
  .sort((a, b) => fs.statSync(`${OUT}/${b}`).mtimeMs - fs.statSync(`${OUT}/${a}`).mtimeMs);
if (files.length > 0) {
  fs.renameSync(`${OUT}/${files[0]}`, `${OUT}/demo.webm`);
  console.log(`Видео: ${OUT}/demo.webm`);
} else {
  console.error("Видео не создано");
  process.exitCode = 1;
}
