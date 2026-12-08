import { test, expect } from "@playwright/test";

test("без входа главная ведёт на экран входа", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Вход" })).toBeVisible();
});

test("серверный маршрут доступен без ключей", async ({ page }) => {
  await page.goto("/api/health");
  await expect(page.locator("body")).toContainText('"ok":true');
});

test("форма входа проверяет поля до запроса к серверу", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Войти" }).click();
  await expect(page.getByText("Введите email в виде name@example.com")).toBeVisible();
  await expect(page.getByText("Пароль — не меньше 8 символов")).toBeVisible();
});
