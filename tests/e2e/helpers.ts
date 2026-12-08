import { expect, type Page } from "@playwright/test";

/** Тестовый аккаунт A (роль user). Локально — из .env.local, в CI — из Secrets репозитория. */
export function testUser() {
  const email = process.env.TEST_USER_A_EMAIL;
  const password = process.env.TEST_USER_A_PASSWORD;
  if (!email || !password) {
    throw new Error("Нет TEST_USER_A_EMAIL / TEST_USER_A_PASSWORD: заполните .env.local или Secrets репозитория");
  }
  return { email, password };
}

export async function signIn(page: Page) {
  const { email, password } = testUser();
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Пароль").fill(password);
  await page.getByRole("button", { name: "Войти" }).click();
  await expect(page).toHaveURL(/\/(\?.*)?$/);
}

/** «1 234,56 ₽» → 123456 копеек; без parseFloat (CLAUDE.md, запрет 5). */
export function rubToKopecks(text: string): number {
  const match = /(\d[\d\s]*),(\d{2})/.exec(text);
  if (!match) throw new Error(`Не сумма: ${text}`);
  return Number.parseInt(match[1].replace(/\s/g, ""), 10) * 100 + Number.parseInt(match[2], 10);
}

/** Расходы месяца из карточки «Итог месяца»; 0, если операций нет и карточек нет. */
export async function monthExpenses(page: Page): Promise<number> {
  const totals = page.getByRole("region", { name: "Итог месяца" });
  const empty = page.getByText(/операций пока нет|Сводки за .* пока нет/);
  await expect(totals.or(empty)).toBeVisible();
  if (await empty.isVisible()) return 0;
  const card = totals.locator("div").filter({ hasText: "Расходы" });
  return rubToKopecks(await card.innerText());
}

/** Дата YYYY-MM-DD, сдвинутая на days дней (календарная арифметика в UTC). */
export function shiftDate(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
