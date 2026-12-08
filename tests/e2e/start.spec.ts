import { test, expect } from "@playwright/test";
test("главный экран и запрос к серверу доступны без ключей", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Операции" })).toBeVisible();
  await page.goto("/api/health");
  await expect(page.locator("body")).toContainText('"ok":true');
});

test("состояние ошибки включается параметром адреса", async ({ page }) => {
  await page.goto("/?state=error");
  await expect(page.getByRole("alert")).toContainText(
    "Не удалось загрузить операции",
  );
  await expect(page.getByRole("link", { name: "Повторить" })).toBeVisible();
});
