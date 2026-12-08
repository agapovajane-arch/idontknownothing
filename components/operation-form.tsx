"use client";

import Link from "next/link";
import { useActionState, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import type { OperationFormState } from "@/app/operations/actions";
import type { OperationType } from "@/lib/money";
import { validateOperation, type FieldErrors } from "@/lib/operation-input";
import type { Category } from "@/lib/operations";

interface OperationFormProps {
  /** Server action: создание или изменение. */
  action: (prev: OperationFormState, formData: FormData) => Promise<OperationFormState>;
  categories: Category[];
  /** Начальные значения: пустые для новой операции, из базы — для изменения. */
  initial: { amount: string; type: OperationType; category: string; date: string; comment: string };
  submitLabel: string;
  /** Куда ведёт «Отмена»: в форме изменения — в месяц операции, по умолчанию — на главный. */
  cancelHref?: string;
}

/** Форма операции. Проверяет поля в браузере, server action проверяет их ещё раз, база — третий раз. */
export function OperationForm({ action, categories, initial, submitLabel, cancelHref = "/" }: OperationFormProps) {
  const [state, formAction, pending] = useActionState(action, {});
  const [clientErrors, setClientErrors] = useState<FieldErrors | null>(null);
  const values = { ...initial, ...state.values };
  const [type, setType] = useState<OperationType>(values.type === "income" ? "income" : "expense");
  const errors = clientErrors ?? state.fieldErrors ?? {};
  const options = categories.filter((c) => c.kind === type);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget);
    const checked = validateOperation({
      amount: String(data.get("amount") ?? ""),
      type: String(data.get("type") ?? ""),
      categoryId: String(data.get("category") ?? ""),
      date: String(data.get("date") ?? ""),
      comment: String(data.get("comment") ?? ""),
    });
    if (checked.errors) {
      event.preventDefault();
      setClientErrors(checked.errors);
      return;
    }
    setClientErrors(null);
  }

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-6 rounded-card border border-line bg-surface p-4 shadow-card sm:p-6"
    >
      {state.serverError && (
        <div role="alert" className="rounded-control border border-danger p-4">
          <p className="text-body font-semibold text-danger">Не удалось сохранить операцию</p>
          <p className="mt-1 text-caption text-secondary">{state.serverError}</p>
        </div>
      )}

      <fieldset className="flex flex-col gap-2">
        <legend className="text-caption text-secondary">Тип</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(["expense", "income"] as const).map((kind) => (
            <label
              key={kind}
              className="flex cursor-pointer items-center gap-2 rounded-control border border-line p-4 text-body has-[:checked]:border-primary has-[:checked]:bg-muted"
            >
              <input
                type="radio"
                name="type"
                value={kind}
                checked={type === kind}
                onChange={() => setType(kind)}
              />
              {kind === "expense" ? "Расход" : "Доход"}
            </label>
          ))}
        </div>
      </fieldset>

      <Field id="amount" label="Сумма, ₽" error={errors.amount}>
        <input
          id="amount"
          name="amount"
          inputMode="decimal"
          autoComplete="off"
          placeholder="1 500,00"
          defaultValue={values.amount}
          aria-invalid={errors.amount ? true : undefined}
          aria-describedby={errors.amount ? "amount-error" : undefined}
          className="text-body aria-[invalid=true]:border-danger"
        />
      </Field>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field id="category" label="Категория" error={errors.category}>
          <select
            id="category"
            name="category"
            key={type}
            defaultValue={options.some((c) => c.id === values.category) ? values.category : options[0]?.id}
            aria-invalid={errors.category ? true : undefined}
            className="text-body aria-[invalid=true]:border-danger"
          >
            {options.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field id="date" label="Дата" error={errors.date}>
          <input
            id="date"
            name="date"
            type="date"
            defaultValue={values.date}
            aria-invalid={errors.date ? true : undefined}
            className="text-body aria-[invalid=true]:border-danger"
          />
        </Field>
      </div>

      <Field id="comment" label="Комментарий (необязательно)" error={errors.comment}>
        <input
          id="comment"
          name="comment"
          placeholder="Например, Пятёрочка, молоко"
          defaultValue={values.comment}
          aria-invalid={errors.comment ? true : undefined}
          className="text-body aria-[invalid=true]:border-danger"
        />
      </Field>

      <div className="flex flex-col-reverse gap-4 sm:flex-row sm:justify-end">
        <Button asChild variant="outline">
          <Link href={cancelHref}>Отмена</Link>
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Сохраняем…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-caption text-secondary">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-caption text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
