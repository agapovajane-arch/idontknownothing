import { describe, expect, test } from "vitest";
import { validateOperation } from "@/lib/operation-input";

const valid = {
  amount: "1 500,50",
  type: "expense",
  categoryId: "3f1c2a4e-1b2c-4d5e-8f90-123456789abc",
  date: "2026-12-08",
  comment: "  Пятёрочка  ",
};

describe("validateOperation (AC-4: неверный ввод не уходит на сервер)", () => {
  test("правильная форма превращается в запись для базы: копейки, обрезанный комментарий", () => {
    const result = validateOperation(valid);
    expect(result.errors).toBeNull();
    expect(result.input).toEqual({
      amount_kopecks: 150050,
      type: "expense",
      category_id: valid.categoryId,
      date: "2026-12-08",
      comment: "Пятёрочка",
    });
  });

  test.each(["0", "0,00", "абв", "-5", "", "1,234"])("сумма «%s» отклоняется с подсказкой", (amount) => {
    const result = validateOperation({ ...valid, amount });
    expect(result.input).toBeNull();
    expect(result.errors?.amount).toMatch(/^Введите сумму больше нуля, например 1\s500 или 249,90$/);
  });

  test("пустой комментарий сохраняется как null", () => {
    expect(validateOperation({ ...valid, comment: "   " }).input?.comment).toBeNull();
  });

  test("комментарий длиннее 200 символов отклоняется, ровно 200 — проходит", () => {
    expect(validateOperation({ ...valid, comment: "x".repeat(201) }).errors?.comment).toContain("201");
    expect(validateOperation({ ...valid, comment: "x".repeat(200) }).errors).toBeNull();
  });

  test("тип, категория и дата проверяются каждый своим текстом", () => {
    const result = validateOperation({ ...valid, type: "gift", categoryId: "food", date: "" });
    expect(result.errors).toEqual({
      type: "Выберите, доход это или расход",
      category: "Выберите категорию из списка",
      date: "Укажите дату операции",
    });
  });
});
