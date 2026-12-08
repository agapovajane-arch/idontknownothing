import { AppHeader } from "@/components/app-header";
import { OperationForm, type FormState } from "@/components/operation-form";
import type { Operation } from "@/lib/money";

type SearchParams = { [key: string]: string | string[] | undefined };

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

/** Экран «Новая операция». Состояние отправки: ?state=error|success, иначе пустая форма. */
export default async function NewOperationPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const value = first(params.state);
  const state: FormState = value === "error" || value === "success" ? value : "idle";

  const amount = Number.parseInt(first(params.amount) ?? "", 10);
  const saved: Operation = {
    id: "saved",
    amountKopecks: Number.isInteger(amount) && amount > 0 ? amount : 150000,
    type: first(params.type) === "income" ? "income" : "expense",
    category: first(params.category) ?? "Продукты",
    date: "2026-11-15",
  };

  return (
    <>
      <AppHeader current="new" />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <h1 className="text-display font-semibold">Новая операция</h1>
        <p className="mt-1 text-body text-secondary">Покупка или поступление денег</p>
        <div className="mt-8">
          <OperationForm key={state} state={state} saved={saved} />
        </div>
      </main>
    </>
  );
}
