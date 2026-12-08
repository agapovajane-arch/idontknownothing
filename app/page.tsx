import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { MonthTotals } from "@/components/month-totals";
import { OperationRow } from "@/components/operation-row";
import { SkeletonList, StateMessage } from "@/components/states";
import { Button } from "@/components/ui/button";
import { mockOperations } from "@/lib/mock-operations";
import { sortByDateDesc, summarize } from "@/lib/money";
import { readDataState } from "@/lib/screen-state";

/** Главный экран «Операции». Состояние: ?state=loading|empty|error, иначе успех. */
export default async function OperationsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const state = readDataState((await searchParams).state);
  const operations = state === "success" ? sortByDateDesc(mockOperations) : [];

  return (
    <>
      <AppHeader current="operations" />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-display font-semibold">Операции</h1>
            <p className="mt-1 text-body text-secondary">Ноябрь 2026</p>
          </div>
          <Button asChild>
            <Link href="/operations/new">Добавить операцию</Link>
          </Button>
        </div>

        <div className="mt-8">
          {state === "loading" && <SkeletonList rows={5} label="Загружаем операции" />}

          {state === "empty" && (
            <StateMessage
              title="В ноябре операций пока нет"
              hint="Добавьте первую покупку или поступление — итог месяца посчитается сам."
              actionLabel="Добавить операцию"
              actionHref="/operations/new"
            />
          )}

          {state === "error" && (
            <StateMessage
              tone="error"
              title="Не удалось загрузить операции"
              hint="Проверьте интернет и попробуйте ещё раз — сохранённые операции не пропали."
              actionLabel="Повторить"
              actionHref="/"
            />
          )}

          {state === "success" && (
            <div className="flex flex-col gap-8">
              <MonthTotals summary={summarize(operations)} />
              <ul
                aria-label="Список операций"
                className="divide-y divide-line rounded-card border border-line bg-surface shadow-card"
              >
                {operations.map((operation) => (
                  <OperationRow key={operation.id} operation={operation} />
                ))}
              </ul>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
