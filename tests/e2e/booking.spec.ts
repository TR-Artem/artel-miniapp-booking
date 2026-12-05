import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.beforeAll(async ({ request }) => {
  const login = await request.post("/api/admin/login", {
    data: { login: "admin", password: "admin123" },
  });
  const cookie = login.headers()["set-cookie"]?.split(";")[0];
  if (cookie) {
    await request.post("/api/admin/demo/reset", { headers: { cookie } });
  }
});

test("клиент записывается за три экрана", async ({ page }) => {
  await page.goto("/api/demo/login?next=/");
  await page.getByText(/Рады видеть/).waitFor();

  await page.locator('a[href="/services"]').first().click();
  await page.waitForURL("**/services");
  await page.getByRole("heading", { name: "Астра" }).waitFor();

  await page.getByRole("button", { name: /^Выбрать / }).first().click();
  await page.getByRole("button", { name: /Выбрать мастера и время/ }).click();
  await page.getByText("Мастер", { exact: true }).waitFor();

  const slot = page.locator("button").filter({ hasText: /^\d{2}:\d{2}$/ }).first();
  await slot.click();
  await page.getByRole("button", { name: /Продолжить/ }).click();
  await page.waitForURL("**/confirm?**");
  await page.getByText("Проверьте запись").waitFor();

  await page.getByRole("button", { name: /Подтвердить запись/ }).click();
  await expect(page.getByText("Вы записаны")).toBeVisible();
});

test("админ входит, фильтрует и выгружает CSV", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByText("Вход для администратора").waitFor();
  await page.locator("#password").fill("admin123");
  await page.getByRole("button", { name: "Войти" }).click();
  await page.waitForURL("**/admin");
  await expect(page.getByText("Расписание")).toBeVisible();
  await expect(page.getByLabel("Фильтр по мастеру")).toBeVisible();

  const csvButton = page.getByRole("button", { name: /CSV/ });
  for (let attempt = 0; attempt < 21 && (await csvButton.isDisabled()); attempt += 1) {
    await page.getByRole("button", { name: "Следующий день" }).click();
    await page.waitForTimeout(400);
  }
  await expect(csvButton).toBeEnabled();

  const downloadPromise = page.waitForEvent("download");
  await csvButton.click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toContain("astra-bookings");
});

test("тёмная тема применяется автоматически", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/api/demo/login?next=/");
  await page.getByText(/Рады видеть/).waitFor();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator('a[href="/services"]').first()).toBeVisible();
});

test("главная и меню проходят axe без critical-ошибок", async ({ page }) => {
  await page.goto("/api/demo/login?next=/");
  await page.getByText(/Рады видеть/).waitFor();

  for (const path of ["/", "/services"]) {
    await page.goto(path);
    await page.waitForTimeout(1200);
    const results = await new AxeBuilder({ page }).analyze();
    const critical = results.violations.filter(
      (violation) => violation.impact === "critical" || violation.impact === "serious",
    );
    expect(critical, `${path}: ${critical.map((item) => item.id).join(", ")}`).toEqual([]);
  }
});
