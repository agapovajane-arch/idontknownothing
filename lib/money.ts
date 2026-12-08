export type OperationType = "income" | "expense";

export interface Operation {
  id: string;
  /** Сумма в копейках, всегда положительное целое число. Знак задаёт type. */
  amountKopecks: number;
  type: OperationType;
  category: string;
  /** Дата в формате YYYY-MM-DD. */
  date: string;
  comment?: string;
}

export interface MonthSummary {
  incomeKopecks: number;
  expenseKopecks: number;
  balanceKopecks: number;
}

const rubFormatter = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Переводит копейки в строку рублей только для вывода: 150050 → «1 500,50 ₽». */
export function formatRub(kopecks: number): string {
  const sign = kopecks < 0 ? "−" : "";
  const abs = Math.abs(kopecks);
  const rubles = Math.trunc(abs / 100);
  const rest = abs % 100;
  const [whole] = rubFormatter.format(rubles).split(",");
  return `${sign}${whole},${String(rest).padStart(2, "0")} ₽`;
}

/** Сумма операции со знаком для списка: доход «+», расход «−». */
export function formatSignedAmount(operation: Operation): string {
  const sign = operation.type === "income" ? "+" : "−";
  return `${sign}${formatRub(operation.amountKopecks)}`;
}

export function summarize(operations: Operation[]): MonthSummary {
  let incomeKopecks = 0;
  let expenseKopecks = 0;
  for (const operation of operations) {
    if (operation.type === "income") incomeKopecks += operation.amountKopecks;
    else expenseKopecks += operation.amountKopecks;
  }
  return {
    incomeKopecks,
    expenseKopecks,
    balanceKopecks: incomeKopecks - expenseKopecks,
  };
}

/**
 * Разбирает ввод пользователя «1 500,5» или «1500.50» в копейки (150050).
 * Без parseFloat: целая и дробная части читаются отдельно как целые числа.
 * Возвращает null, если ввод не сумма или сумма не больше нуля.
 */
export function parseRubToKopecks(input: string): number | null {
  const cleaned = input.replace(/[\s ₽]/g, "");
  const match = /^(\d{1,9})(?:[.,](\d{1,2}))?$/.exec(cleaned);
  if (!match) return null;
  const rubles = Number.parseInt(match[1], 10);
  const kopecks = match[2] ? Number.parseInt(match[2].padEnd(2, "0"), 10) : 0;
  const total = rubles * 100 + kopecks;
  return total > 0 ? total : null;
}

export function sortByDateDesc(operations: Operation[]): Operation[] {
  return [...operations].sort((a, b) => b.date.localeCompare(a.date));
}

export interface CategoryTotal {
  category: string;
  kopecks: number;
  /** Доля от всех расходов, целые проценты. */
  percent: number;
}

/** Расходы по категориям, от большей суммы к меньшей. */
export function expensesByCategory(operations: Operation[]): CategoryTotal[] {
  const totals = new Map<string, number>();
  for (const operation of operations) {
    if (operation.type !== "expense") continue;
    totals.set(operation.category, (totals.get(operation.category) ?? 0) + operation.amountKopecks);
  }
  const all = [...totals.values()].reduce((sum, value) => sum + value, 0);
  return [...totals.entries()]
    .map(([category, kopecks]) => ({
      category,
      kopecks,
      percent: all === 0 ? 0 : Math.round((kopecks * 100) / all),
    }))
    .sort((a, b) => b.kopecks - a.kopecks);
}

/** Копейки в строку для поля ввода: 124990 → «1249,90». Обратная к parseRubToKopecks. */
export function formatKopecksForInput(kopecks: number): string {
  const rubles = Math.trunc(kopecks / 100);
  const rest = kopecks % 100;
  return `${rubles},${String(rest).padStart(2, "0")}`;
}
