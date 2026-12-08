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


/** Переводит копейки в строку рублей только для вывода: 150050 → «1 500,50 ₽». */
export function formatRub(kopecks: number): string {
  return `${(kopecks / 100).toFixed(2).replace(".", ",")} ₽`;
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
