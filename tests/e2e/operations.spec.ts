import { test, expect, type Page } from "@playwright/test";
import { monthRange, todayMoscow } from "../../lib/month";
import { monthExpenses, shiftDate, signIn } from "./helpers";

// Ключевой сценарий — docs/acceptance.md. Тесты работают с живой базой под тестовым аккаунтом A
// и в конце удаляют всё, что создали (комментарий с меткой e2e).
test.describe.configure({ mode: "serial" });

const month = monthRange(undefined);
const tag = () => `e2e ${Date.now()}`;
/** Сообщение об успехе над списком (role=status есть и у заглушки загрузки — ищем по тексту). */
const saved = (page: Page, text: string) => page.getByRole("status").filter({ hasText: text });

async function openNewForm(page: Page) {
  await page.getByRole("link", { name: "Добавить операцию" }).first().click();
  await expect(page.getByRole("heading", { name: "Новая операция" })).toBeVisible();
}

async function deleteByComment(page: Page, comment: string, monthKey = month.key) {
  await page.goto(`/?month=${monthKey}`);
  const row = page.getByRole("link", { name: /^Изменить:/ }).filter({ hasText: comment });
  if ((await row.count()) === 0) return;
  await row.first().click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Удалить операцию" }).click();
  await expect(saved(page, "Операция удалена")).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await signIn(page);
});

// Каждый прогон работает в своём случайном месяце 2001–2020: CI запускает push и pull_request
// одновременно под одним тестовым аккаунтом, и общий месяц сбивал бы итог соседнему прогону.
function isolatedMonth() {
  const index = Math.floor(Math.random() * 240);
  return monthRange(`${2001 + Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`);
}

test("добавление, изменение и удаление расхода меняют итог месяца", async ({ page }) => {
  const comment = tag();
  const target = isolatedMonth();
  await page.goto(`/?month=${target.key}`);
  const before = await monthExpenses(page);

  try {
    // AC-1: добавление
    await openNewForm(page);
    await page.getByLabel("Расход", { exact: true }).check();
    await page.getByLabel("Сумма, ₽").fill("123,45");
    await page.getByLabel("Дата", { exact: true }).fill(`${target.key}-15`);
    await page.getByLabel("Комментарий (необязательно)").fill(comment);
    await page.getByRole("button", { name: "Сохранить", exact: true }).click();

    await expect(saved(page, "Операция добавлена")).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`month=${target.key}`));
    const row = page.getByRole("link", { name: /^Изменить:/ }).filter({ hasText: comment });
    await expect(row).toHaveCount(1);
    await expect(row).toContainText("−123,45");
    expect(await monthExpenses(page)).toBe(before + 12345);

    await page.goto(`/summary?month=${target.key}`);
    await expect(page.getByRole("heading", { name: "Сводка" })).toBeVisible();
    expect(await monthExpenses(page)).toBe(before + 12345);

    // AC-2: изменение суммы
    await page.goto(`/?month=${target.key}`);
    await row.click();
    await expect(page.getByRole("heading", { name: "Изменить операцию" })).toBeVisible();
    await expect(page.getByLabel("Сумма, ₽")).toHaveValue("123,45");
    await page.getByLabel("Сумма, ₽").fill("200");
    await page.getByRole("button", { name: "Сохранить изменения" }).click();

    await expect(saved(page, "Изменения сохранены")).toBeVisible();
    await expect(row).toContainText("−200,00");
    expect(await monthExpenses(page)).toBe(before + 20000);

    // AC-3: удаление
    await row.click();
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Удалить операцию" }).click();

    await expect(saved(page, "Операция удалена")).toBeVisible();
    await expect(row).toHaveCount(0);
    expect(await monthExpenses(page)).toBe(before);
  } finally {
    await deleteByComment(page, comment, target.key);
  }
});

test("неверная сумма — подсказка под полем, запрос не уходит", async ({ page }) => {
  await page.goto("/operations/new");
  for (const amount of ["0", "абв"]) {
    await page.getByLabel("Сумма, ₽").fill(amount);
    await page.getByRole("button", { name: "Сохранить", exact: true }).click();
    await expect(page.getByText(/Введите сумму больше нуля/)).toBeVisible();
    await expect(page).toHaveURL(/\/operations\/new$/);
  }
});

test("дата в будущем — база отклоняет, форма сохраняет ввод", async ({ page }) => {
  const comment = tag();
  await page.goto("/operations/new");
  await page.getByLabel("Сумма, ₽").fill("50");
  await page.getByLabel("Дата", { exact: true }).fill(shiftDate(todayMoscow(), 2));
  await page.getByLabel("Комментарий (необязательно)").fill(comment);
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();

  const alert = page.getByRole("alert").filter({ hasText: "Не удалось сохранить операцию" });
  await expect(alert).toBeVisible();
  await expect(alert).toContainText("Дата не может быть позже завтрашнего дня");
  await expect(page.getByLabel("Сумма, ₽")).toHaveValue("50");
  await expect(page.getByLabel("Комментарий (необязательно)")).toHaveValue(comment);

  await page.goto(`/?month=${monthRange(shiftDate(todayMoscow(), 2).slice(0, 7)).key}`);
  await expect(page.getByText(comment)).toHaveCount(0);
});

// AC-6 и docs/bugs.md: «Отмена» в форме изменения должна вернуть в месяц, из которого пришли.
test("отмена изменения возвращает в месяц операции", async ({ page }) => {
  const comment = tag();
  const prev = monthRange(month.prev);
  await page.goto("/operations/new");
  await page.getByLabel("Сумма, ₽").fill("10");
  await page.getByLabel("Дата", { exact: true }).fill(`${prev.key}-15`);
  await page.getByLabel("Комментарий (необязательно)").fill(comment);
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(saved(page, "Операция добавлена")).toBeVisible();

  try {
    await expect(page).toHaveURL(new RegExp(`month=${prev.key}`));
    await page.getByRole("link", { name: /^Изменить:/ }).filter({ hasText: comment }).click();
    await expect(page.getByRole("heading", { name: "Изменить операцию" })).toBeVisible();
    await page.getByRole("link", { name: "Отмена" }).click();

    await expect(page).toHaveURL(new RegExp(`/\\?month=${prev.key}$`));
    await expect(page.getByText(prev.label)).toBeVisible();
  } finally {
    await deleteByComment(page, comment, prev.key);
  }
});
