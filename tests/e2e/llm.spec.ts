import { test, expect } from "@playwright/test";
import { signIn } from "./helpers";

// LLM-подсказка категории. В e2e сервер запущен с LLM_MODE=fixture (playwright.config.ts):
// модель не вызывается, проверяется связка форма → server action → поле «Категория».
// Качество самой модели проверяет тест-набор docs/llm-evals.md (npm run eval:llm).

test.beforeEach(async ({ page }) => {
  await signIn(page);
});

test("подсказка ставит категорию в поле, сохраняет пользователь сам", async ({ page }) => {
  await page.goto("/operations/new");
  await page.getByLabel("Категория").selectOption({ label: "Транспорт" });
  await page.getByLabel("Комментарий (необязательно)").fill("Пятёрочка, молоко");
  await page.getByRole("button", { name: "Подсказать категорию" }).click();

  await expect(page.getByText("Подсказка: Продукты")).toBeVisible();
  await expect(page.getByLabel("Категория").locator("option:checked")).toHaveText("Продукты");
  await expect(page).toHaveURL(/\/operations\/new$/); // ничего не сохранилось само
});

test("повторная подсказка после ручного выбора снова ставит категорию", async ({ page }) => {
  // Баг из ревью: подсказка → «Продукты», пользователь руками выбрал «Кафе»,
  // снова «Подсказать» — в поле оставалось «Кафе», а текст говорил «выбрано Продукты».
  await page.goto("/operations/new");
  const category = page.getByLabel("Категория");
  await page.getByLabel("Комментарий (необязательно)").fill("Пятёрочка, молоко");
  await page.getByRole("button", { name: "Подсказать категорию" }).click();
  await expect(category.locator("option:checked")).toHaveText("Продукты");

  await category.selectOption({ label: "Кафе" });
  await page.getByRole("button", { name: "Подсказать категорию" }).click();
  await expect(page.getByText("Подсказка: Продукты")).toBeVisible();
  await expect(category.locator("option:checked")).toHaveText("Продукты");
});

test("пустой комментарий — просьба написать комментарий", async ({ page }) => {
  await page.goto("/operations/new");
  await page.getByRole("button", { name: "Подсказать категорию" }).click();
  await expect(page.getByText("Сначала напишите комментарий")).toBeVisible();
});

for (const [state, text] of [
  ["loading", "Спрашиваем модель"],
  ["error", "Сервис подсказок сейчас недоступен"],
  ["timeout", "Подсказка не пришла за 8 секунд"],
] as const) {
  test(`?llm=${state} показывает состояние «${text}»`, async ({ page }) => {
    await page.goto(`/operations/new?llm=${state}`);
    await expect(page.getByText(text)).toBeVisible();
    if (state === "loading") await expect(page.getByRole("button", { name: "Подбираем…" })).toBeDisabled();
  });
}
