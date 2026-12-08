import Link from "next/link";
import { mockOperations } from "@/lib/mock-operations";
import {
  formatRub,
  formatSignedAmount,
  sortByDateDesc,
  summarize,
} from "@/lib/money";

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

export default function OperationsPage() {
  const operations = sortByDateDesc(mockOperations);
  const summary = summarize(operations);

  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <Link href="/" className="text-caption text-secondary underline">
        ← На главную
      </Link>
      <h1 className="mt-4 text-display font-semibold">Операции</h1>
      <p className="mt-2 text-body text-secondary">Ноябрь 2026 · моковые данные</p>

      <section
        aria-label="Итог месяца"
        className="mt-8 grid gap-4 sm:grid-cols-3"
      >
        <div className="rounded-card border border-line bg-surface p-5 shadow-card">
          <p className="text-caption text-secondary">Доходы</p>
          <p className="mt-1 text-title font-semibold text-success">
            {formatRub(summary.incomeKopecks)}
          </p>
        </div>
        <div className="rounded-card border border-line bg-surface p-5 shadow-card">
          <p className="text-caption text-secondary">Расходы</p>
          <p className="mt-1 text-title font-semibold text-danger">
            {formatRub(summary.expenseKopecks)}
          </p>
        </div>
        <div className="rounded-card border border-line bg-surface p-5 shadow-card">
          <p className="text-caption text-secondary">Остаток</p>
          <p className="mt-1 text-title font-semibold">
            {formatRub(summary.balanceKopecks)}
          </p>
        </div>
      </section>

      <ul aria-label="Список операций" className="mt-8 divide-y divide-line rounded-card border border-line bg-surface shadow-card">
        {operations.map((operation) => (
          <li key={operation.id} className="flex items-center justify-between gap-4 p-4">
            <div>
              <p className="font-semibold">{operation.category}</p>
              <p className="text-caption text-secondary">
                {dateFormatter.format(new Date(operation.date))}
                {operation.comment ? ` · ${operation.comment}` : ""}
              </p>
            </div>
            <p
              className={
                operation.type === "income"
                  ? "font-semibold whitespace-nowrap text-success"
                  : "font-semibold whitespace-nowrap text-danger"
              }
            >
              {formatSignedAmount(operation)}
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}
