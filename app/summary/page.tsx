import { AppHeader } from "@/components/app-header";
import { MonthTotals } from "@/components/month-totals";
import { SkeletonList, StateMessage } from "@/components/states";
import { mockOperations } from "@/lib/mock-operations";
import { expensesByCategory, formatRub, summarize } from "@/lib/money";
import { readDataState } from "@/lib/screen-state";

/** Экран «Сводка». Состояние: ?state=loading|empty|error, иначе успех. */
export default async function SummaryPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const state = readDataState((await searchParams).state);
  const operations = state === "success" ? mockOperations : [];
  const categories = expensesByCategory(operations);

  return (
    <>
      <AppHeader current="summary" />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <h1 className="text-display font-semibold">Сводка</h1>
        <p className="mt-1 text-body text-secondary">Ноябрь 2026</p>

        <div className="mt-8">
          {state === "loading" && <SkeletonList rows={3} label="Считаем сводку" />}

          {state === "empty" && (
            <StateMessage
              title="Сводки за ноябрь пока нет"
              hint="Сводка появится после первой операции в этом месяце."
              actionLabel="Добавить операцию"
              actionHref="/operations/new"
            />
          )}

          {state === "error" && (
            <StateMessage
              tone="error"
              title="Не удалось посчитать сводку"
              hint="Проверьте интернет и попробуйте ещё раз."
              actionLabel="Повторить"
              actionHref="/summary"
            />
          )}

          {state === "success" && (
            <div className="flex flex-col gap-8">
              <MonthTotals summary={summarize(operations)} />
              <section aria-labelledby="by-category">
                <h2 id="by-category" className="text-title font-semibold">
                  Расходы по категориям
                </h2>
                <ul className="mt-4 divide-y divide-line rounded-card border border-line bg-surface shadow-card">
                  {categories.map((row) => (
                    <li key={row.category} className="flex items-center justify-between gap-4 p-4">
                      <div className="min-w-0">
                        <p className="truncate text-body font-semibold">{row.category}</p>
                        <p className="text-caption text-secondary">{row.percent === 0 ? "меньше 1%" : `${row.percent}%`} расходов</p>
                      </div>
                      <p className="shrink-0 text-body font-semibold whitespace-nowrap text-danger">
                        {formatRub(-row.kopecks)}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
