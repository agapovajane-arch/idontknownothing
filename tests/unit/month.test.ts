import { expect, test } from "vitest";
import { monthRange, todayMoscow } from "@/lib/month";

test("todayMoscow считает дату по Москве, а не по UTC", () => {
  // 31 декабря 22:30 UTC — в Москве уже 1 января.
  expect(todayMoscow(new Date("2026-12-31T22:30:00Z"))).toBe("2027-01-01");
});

test("monthRange даёт границы месяца для выборки и соседние месяцы через год", () => {
  const range = monthRange("2026-12");
  expect(range).toMatchObject({ key: "2026-12", start: "2026-12-01", end: "2027-01-01", prev: "2026-11", next: "2027-01" });
  expect(range.label).toBe("Декабрь 2026");
  expect(monthRange("2026-01").prev).toBe("2025-12");
});

test("monthRange игнорирует неверный параметр и берёт текущий месяц по Москве", () => {
  const now = new Date("2026-12-08T10:00:00Z");
  expect(monthRange("2026-13", now).key).toBe("2026-12");
  expect(monthRange("<script>", now).key).toBe("2026-12");
});
