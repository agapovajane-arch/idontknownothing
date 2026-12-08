"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import type { DeleteState } from "@/app/operations/actions";

interface DeleteOperationProps {
  action: (prev: DeleteState) => Promise<DeleteState>;
}

/** Кнопка удаления с подтверждением. Строка удаляется из базы безвозвратно. */
export function DeleteOperation({ action }: DeleteOperationProps) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!window.confirm("Удалить операцию? Отменить это нельзя.")) event.preventDefault();
      }}
      className="flex flex-col gap-2"
    >
      {state.serverError && (
        <p role="alert" className="text-caption text-danger">
          {state.serverError}
        </p>
      )}
      <Button type="submit" variant="outline" disabled={pending} className="border-danger text-danger">
        {pending ? "Удаляем…" : "Удалить операцию"}
      </Button>
    </form>
  );
}
