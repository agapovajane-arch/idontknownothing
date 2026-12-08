import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { MonthSwitcher } from "@/components/month-switcher";
import { MonthTotals } from "@/components/month-totals";
import { OperationRow } from "@/components/operation-row";
import { StateMessage } from "@/components/states";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { toUserMessage } from "@/lib/db-errors";
import { summarize } from "@/lib/money";
import { monthRange } from "@/lib/month";
import { listOperations } from "@/lib/operations";

const SAVED: Record<string, string> = {
  created: "Операция добавлена",
  updated: "Изменения сохранены",
  deleted: "Операция удалена",
};

type SearchParams = { [key: string]: string | string[] | undefined };
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Главный экран «Операции»: операции пользователя за месяц из Supabase. */
export default async function OperationsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const user = await requireUser();
  const month = monthRange(first(params.month));
  const { data: operations, error } = await listOperations(month);
  const saved = SAVED[first(params.saved) ?? ""];

  return (
    <>
      <AppHeader current="operations" user={user} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-display font-semibold">Операции</h1>
            <MonthSwitcher month={month} basePath="/" />
          </div>
          <Button asChild>
            <Link href="/operations/new">Добавить операцию</Link>
          </Button>
        </div>

        {saved && (
          <p role="status" className="mt-6 rounded-control bg-muted p-4 text-body text-success">
            {saved}
          </p>
        )}

        <div className="mt-8">
          {error && (
            <StateMessage
              tone="error"
              title="Не удалось загрузить операции"
              hint={toUserMessage(error)}
              actionLabel="Повторить"
              actionHref={`/?month=${month.key}`}
            />
          )}

          {operations && operations.length === 0 && (
            <StateMessage
              title={`За ${month.label.toLowerCase()} операций пока нет`}
              hint="Добавьте первую покупку или поступление — итог месяца посчитается сам."
              actionLabel="Добавить операцию"
              actionHref="/operations/new"
            />
          )}

          {operations && operations.length > 0 && (
            <div className="flex flex-col gap-6">
              <MonthTotals summary={summarize(operations)} />
              <ul
                aria-label="Список операций"
                className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface shadow-card"
              >
                {operations.map((operation) => (
                  <OperationRow
                    key={operation.id}
                    operation={operation}
                    href={`/operations/${operation.id}/edit`}
                  />
                ))}
              </ul>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
