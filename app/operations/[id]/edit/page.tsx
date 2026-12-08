import { AppHeader } from "@/components/app-header";
import { DeleteOperation } from "@/components/delete-operation";
import { OperationForm } from "@/components/operation-form";
import { StateMessage } from "@/components/states";
import { deleteOperation, updateOperation } from "@/app/operations/actions";
import { requireUser } from "@/lib/auth";
import { toUserMessage } from "@/lib/db-errors";
import { formatKopecksForInput } from "@/lib/money";
import { getOperation, listCategories } from "@/lib/operations";

/** Экран изменения и удаления операции. Чужую операцию RLS не вернёт — будет «не найдена». */
export default async function EditOperationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const [operation, categories] = await Promise.all([getOperation(id), listCategories()]);
  const error = operation.error ?? categories.error;

  return (
    <>
      <AppHeader current="new" user={user} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <h1 className="text-display font-semibold">Изменить операцию</h1>
        <div className="mt-8">
          {error && (
            <StateMessage
              tone="error"
              title="Не удалось загрузить операцию"
              hint={toUserMessage(error)}
              actionLabel="Повторить"
              actionHref={`/operations/${id}/edit`}
            />
          )}
          {!error && !operation.data && (
            <StateMessage
              title="Операция не найдена"
              hint="Её удалили или она принадлежит другому пользователю."
              actionLabel="К операциям"
              actionHref="/"
            />
          )}
          {operation.data && categories.data && (
            <div className="flex flex-col gap-6">
              <OperationForm
                action={updateOperation.bind(null, id)}
                categories={categories.data}
                initial={{
                  amount: formatKopecksForInput(operation.data.amountKopecks),
                  type: operation.data.type,
                  category: operation.data.categoryId,
                  date: operation.data.date,
                  comment: operation.data.comment ?? "",
                }}
                submitLabel="Сохранить изменения"
                cancelHref={`/?month=${operation.data.date.slice(0, 7)}`}
              />
              <DeleteOperation action={deleteOperation.bind(null, id)} />
            </div>
          )}
        </div>
      </main>
    </>
  );
}
