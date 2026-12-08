import type { Operation } from "@/lib/money";

/** Моковые операции за ноябрь 2026 — до подключения базы на паре 5. */
export const mockOperations: Operation[] = [
  { id: "op-1", amountKopecks: 8500000, type: "income", category: "Зарплата", date: "2026-11-05", comment: "Аванс" },
  { id: "op-2", amountKopecks: 245090, type: "expense", category: "Продукты", date: "2026-11-06", comment: "Пятёрочка" },
  { id: "op-3", amountKopecks: 6500, type: "expense", category: "Транспорт", date: "2026-11-07", comment: "Метро" },
  { id: "op-4", amountKopecks: 3000000, type: "expense", category: "Жильё", date: "2026-11-10", comment: "Аренда" },
  { id: "op-5", amountKopecks: 150000, type: "income", category: "Подработка", date: "2026-11-12" },
  { id: "op-6", amountKopecks: 89900, type: "expense", category: "Кафе", date: "2026-11-14", comment: "Кофе и обед" },
];
