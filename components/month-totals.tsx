import { formatRub, type MonthSummary } from "@/lib/money";

interface MonthTotalsProps {
  summary: MonthSummary;
}

/** Три карточки итога месяца: доходы, расходы, остаток. */
export function MonthTotals({ summary }: MonthTotalsProps) {
  const items = [
    { label: "Доходы", value: summary.incomeKopecks, tone: "text-success" },
    { label: "Расходы", value: summary.expenseKopecks, tone: "text-danger" },
    { label: "Остаток", value: summary.balanceKopecks, tone: "text-ink" },
  ];
  return (
    <section aria-label="Итог месяца" className="grid gap-4 sm:grid-cols-3">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-card border border-line bg-surface p-4 shadow-card sm:p-6"
        >
          <p className="text-caption text-secondary">{item.label}</p>
          <p className={`mt-1 text-title font-semibold whitespace-nowrap ${item.tone}`}>
            {formatRub(item.value)}
          </p>
        </div>
      ))}
    </section>
  );
}
