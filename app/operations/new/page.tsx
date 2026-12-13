import { AppHeader } from "@/components/app-header";
import { OperationForm, type LlmDemo } from "@/components/operation-form";
import { StateMessage } from "@/components/states";
import { createOperation } from "@/app/operations/actions";
import { requireUser } from "@/lib/auth";
import { toUserMessage } from "@/lib/db-errors";
import { todayMoscow } from "@/lib/month";
import { listCategories } from "@/lib/operations";

/** Экран «Новая операция»: форма создания, запись в Supabase через server action. */
const LLM_DEMO: LlmDemo[] = ["loading", "error", "timeout", "empty", "none"];

/** ?llm=loading|error|timeout|empty|none — состояние подсказки без обращения к модели. */
function llmDemoFrom(value: string | string[] | undefined): LlmDemo | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return LLM_DEMO.find((state) => state === v);
}

export default async function NewOperationPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const llmDemo = llmDemoFrom((await searchParams).llm);
  const user = await requireUser();
  const { data: categories, error } = await listCategories();

  return (
    <>
      <AppHeader current="new" user={user} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <h1 className="text-display font-semibold">Новая операция</h1>
        <p className="mt-1 text-body text-secondary">Покупка или поступление денег</p>
        <div className="mt-8">
          {categories ? (
            <OperationForm
              action={createOperation}
              categories={categories}
              initial={{ amount: "", type: "expense", category: "", date: todayMoscow(), comment: "" }}
              submitLabel="Сохранить"
              llmDemo={llmDemo}
            />
          ) : (
            <StateMessage
              tone="error"
              title="Не удалось открыть форму"
              hint={toUserMessage(error)}
              actionLabel="Повторить"
              actionHref="/operations/new"
            />
          )}
        </div>
      </main>
    </>
  );
}
