import { AppHeader } from "@/components/app-header";
import { MonthSwitcher } from "@/components/month-switcher";
import { MonthTotals } from "@/components/month-totals";
import { StateMessage } from "@/components/states";
import { requireUser } from "@/lib/auth";
import { toUserMessage } from "@/lib/db-errors";
import { expensesByCategory, formatRub, summarize } from "@/lib/money";
import { monthRange } from "@/lib/month";
import { listOperations } from "@/lib/operations";

type SearchParams = { [key: string]: string | string[] | undefined };
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Экран «Сводка» за месяц по операциям пользователя из Supabase. */
export default async function SummaryPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const user = await requireUser();
  const month = monthRange(first(params.month));
  const { data: operations, error } = await listOperations(month);
  const categories = operations ? expensesByCategory(operations) : [];

  return (
    <>
      <AppHeader current="summary" user={user} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <h1 className="text-display font-semibold">Сводка</h1>
        <MonthSwitcher month={month} basePath="/summary" />

        <div className="mt-8">
          {error && (
            <StateMessage
              tone="error"
              title="Не удалось посчитать сводку"
              hint={toUserMessage(error)}
              actionLabel="Повторить"
              actionHref={`/summary?month=${month.key}`}
            />
          )}

          {operations && operations.length === 0 && (
            <StateMessage
              title={`Сводки за ${month.label.toLowerCase()} пока нет`}
              hint="Сводка появится после первой операции в этом месяце."
              actionLabel="Добавить операцию"
              actionHref="/operations/new"
            />
          )}

          {operations && operations.length > 0 && (
            <div className="flex flex-col gap-8">
              <MonthTotals summary={summarize(operations)} />
              <section aria-labelledby="by-category">
                <h2 id="by-category" className="text-title font-semibold">
                  Расходы по категориям
                </h2>
                {categories.length === 0 ? (
                  <p className="mt-4 text-body text-secondary">В этом месяце были только доходы.</p>
                ) : (
                  <ul className="mt-4 divide-y divide-line rounded-card border border-line bg-surface shadow-card">
                    {categories.map((row) => (
                      <li key={row.category} className="flex items-center justify-between gap-4 p-4">
                        <div className="min-w-0">
                          <p className="truncate text-body font-semibold">{row.category}</p>
                          <p className="text-caption text-secondary">
                            {row.percent === 0 ? "меньше 1%" : `${row.percent}%`} расходов
                          </p>
                        </div>
                        <p className="shrink-0 text-body font-semibold whitespace-nowrap text-danger">
                          {formatRub(-row.kopecks)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
