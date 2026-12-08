import { expect, test } from "vitest";
import {
  formatRub,
  formatSignedAmount,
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
