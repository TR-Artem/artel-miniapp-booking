import { chromium } from "playwright";
import fs from "node:fs";

const BASE = process.env.BASE_URL || "https://artel-miniapp-booking.vercel.app";
const OUT = "docs/screenshots";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const errors = [];

const iphone = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  userAgent:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
};

const context = await browser.newContext(iphone);
const page = await context.newPage();
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
page.on("pageerror", (error) => errors.push(error.message));

await page.goto(`${BASE}/api/demo/login?next=/`, { waitUntil: "domcontentloaded" });

const pages = [
  ["home", "/"],
  ["services", "/services"],
  ["booking", "/booking?serviceId=svc_north_cut"],
  ["me", "/me"],
  ["admin-login", "/admin/login"],
];

let overflow = 0;
for (const [name, path] of pages) {
  await page.goto(BASE + path, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  const metrics = await page.evaluate(() => ({
    width: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  const bad = metrics.scrollWidth > metrics.width + 1;
  if (bad) overflow += 1;
  await page.screenshot({
    path: `${OUT}/live-mobile-${name}.jpg`,
    type: "jpeg",
    quality: 86,
  });
  console.log(`${name.padEnd(12)} ${bad ? "OVERFLOW" : "ok"} ${metrics.width}px`);
}

const small = await browser.newContext({
  viewport: { width: 320, height: 568 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
const smallPage = await small.newPage();
for (const [name, path] of [
  ["home-320", "/"],
  ["services-320", "/services"],
]) {
  await smallPage.goto(BASE + path, { waitUntil: "domcontentloaded" });
  await smallPage.waitForTimeout(1000);
  const metrics = await smallPage.evaluate(() => ({
    width: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  const bad = metrics.scrollWidth > metrics.width + 1;
  if (bad) overflow += 1;
  await smallPage.screenshot({
    path: `${OUT}/live-${name}.jpg`,
    type: "jpeg",
    quality: 86,
  });
  console.log(`${name.padEnd(12)} ${bad ? "OVERFLOW" : "ok"} ${metrics.width}px`);
}

await browser.close();

console.log(`\nОшибок консоли: ${errors.length}`);
for (const error of errors.slice(0, 5)) console.log("-", error.slice(0, 160));
console.log(`Горизонтальный скролл: ${overflow === 0 ? "нет" : `${overflow} экран(ов)`}`);

if (errors.length > 0 || overflow > 0) process.exitCode = 1;
