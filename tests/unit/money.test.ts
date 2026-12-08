import { expect, test } from "vitest";
import {
  formatKopecksForInput,
  formatRub,
  expensesByCategory,
  formatSignedAmount,
  parseRubToKopecks,
  sortByDateDesc,
  summarize,
} from "@/lib/money";
import { mockOperations } from "@/lib/mock-operations";

const nbsp = /\s/g;

test("formatRub переводит копейки в рубли с разделителем тысяч", () => {
  expect(formatRub(150050).replace(nbsp, " ")).toBe("1 500,50 ₽");
  expect(formatRub(6500).replace(nbsp, " ")).toBe("65,00 ₽");
  expect(formatRub(-10001).replace(nbsp, " ")).toBe("−100,01 ₽");
});

test("расход показывается со знаком минус, доход — с плюсом", () => {
  const expense = mockOperations.find((o) => o.id === "op-3")!;
  const income = mockOperations.find((o) => o.id === "op-5")!;
  expect(formatSignedAmount(expense).replace(nbsp, " ")).toBe("−65,00 ₽");
  expect(formatSignedAmount(income).replace(nbsp, " ")).toBe("+1 500,00 ₽");
});

test("summarize считает итог месяца в копейках", () => {
  expect(summarize(mockOperations)).toEqual({
    incomeKopecks: 8650000,
    expenseKopecks: 3341490,
    balanceKopecks: 5308510,
  });
});

test("операции идут от новых к старым", () => {
  const ids = sortByDateDesc(mockOperations).map((o) => o.id);
  expect(ids[0]).toBe("op-6");
  expect(ids.at(-1)).toBe("op-1");
});

test("parseRubToKopecks читает рубли с копейками без дробных чисел", () => {
  expect(parseRubToKopecks("1 500,5")).toBe(150050);
  expect(parseRubToKopecks("65")).toBe(6500);
  expect(parseRubToKopecks("0,1")).toBe(10);
  expect(parseRubToKopecks("abc")).toBeNull();
  expect(parseRubToKopecks("0")).toBeNull();
  expect(parseRubToKopecks("1,234")).toBeNull();
});

test("expensesByCategory группирует расходы и считает доли", () => {
  const rows = expensesByCategory(mockOperations);
  expect(rows.map((r) => r.category)).toEqual(["Жильё", "Продукты", "Кафе", "Транспорт"]);
  expect(rows[0]).toEqual({ category: "Жильё", kopecks: 3000000, percent: 90 });
});

test("formatKopecksForInput и parseRubToKopecks взаимно обратны", () => {
  expect(formatKopecksForInput(124990)).toBe("1249,90");
  expect(parseRubToKopecks(formatKopecksForInput(124990))).toBe(124990);
  expect(formatKopecksForInput(6500)).toBe("65,00");
});
