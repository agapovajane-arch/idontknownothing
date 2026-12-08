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

export function sortByDateDesc(operations: Operation[]): Operation[] {
  return [...operations].sort((a, b) => b.date.localeCompare(a.date));
}
