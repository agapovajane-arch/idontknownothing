"use client";

import Link from "next/link";
import { useActionState, useRef, useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import type { OperationFormState } from "@/app/operations/actions";
import { suggestCategoryAction } from "@/app/operations/suggest";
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
  /** Состояние подсказки из адреса ?llm=…, чтобы показать его без обращения к модели (как экраны в КТ-2). */
  llmDemo?: LlmDemo;
}

export type LlmDemo = "loading" | "error" | "timeout" | "empty" | "none";

type LlmState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ok"; category: string }
  | { kind: "none" | "empty" | "error" | "timeout" };

const LLM_TEXT: Record<"none" | "empty" | "error" | "timeout", string> = {
  empty: "Сначала напишите комментарий — по нему подбирается категория.",
  none: "Не получилось подобрать категорию — выберите сами.",
  error: "Сервис подсказок сейчас недоступен. Выберите категорию сами — сохранить можно и без подсказки.",
  timeout: "Подсказка не пришла за 8 секунд. Выберите категорию сами или попробуйте ещё раз.",
};

/** Форма операции. Проверяет поля в браузере, server action проверяет их ещё раз, база — третий раз. */
export function OperationForm({ action, categories, initial, submitLabel, cancelHref = "/", llmDemo }: OperationFormProps) {
  const [state, formAction, pending] = useActionState(action, {});
  const [clientErrors, setClientErrors] = useState<FieldErrors | null>(null);
  const values = { ...initial, ...state.values };
  const [type, setType] = useState<OperationType>(values.type === "income" ? "income" : "expense");
  const errors = clientErrors ?? state.fieldErrors ?? {};
  const options = categories.filter((c) => c.kind === type);
  const commentRef = useRef<HTMLInputElement>(null);
  const [suggestedId, setSuggestedId] = useState<string | null>(null);
  // Номер успешной подсказки: меняет key списка категорий при каждом ответе,
  // даже если модель снова посоветовала то же, а пользователь успел выбрать руками другое.
  const [suggestRound, setSuggestRound] = useState(0);
  const [llm, setLlm] = useState<LlmState>(llmDemo ? { kind: llmDemo } : { kind: "idle" });
  const [suggesting, startSuggest] = useTransition();
  const llmBusy = suggesting || llm.kind === "loading";
  const selectedCategory =
    suggestedId && options.some((c) => c.id === suggestedId)
      ? suggestedId
      : options.some((c) => c.id === values.category)
        ? values.category
        : options[0]?.id;

  function suggest() {
    const comment = commentRef.current?.value ?? "";
    setLlm({ kind: "loading" });
    startSuggest(async () => {
      try {
        const result = await suggestCategoryAction(type, comment);
        if (result.status === "ok" && result.categoryId) {
          setSuggestedId(result.categoryId);
          setSuggestRound((n) => n + 1);
          setLlm({ kind: "ok", category: result.category });
        } else {
          setLlm({ kind: result.status === "ok" ? "none" : result.status });
        }
      } catch {
        setLlm({ kind: "error" });
      }
    });
  }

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
            key={`${type}-${suggestRound}`}
            defaultValue={selectedCategory}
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
          ref={commentRef}
          id="comment"
          name="comment"
          placeholder="Например, Пятёрочка, молоко"
          defaultValue={values.comment}
          aria-invalid={errors.comment ? true : undefined}
          className="text-body aria-[invalid=true]:border-danger"
        />
      </Field>

      <div className="flex flex-col gap-2 rounded-control bg-muted p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-caption text-secondary">Категорию может подсказать модель по комментарию — вы её подтверждаете.</p>
          <Button type="button" variant="outline" onClick={suggest} disabled={llmBusy}>
            {llmBusy ? "Подбираем…" : "Подсказать категорию"}
          </Button>
        </div>
        {llmBusy && (
          <p aria-live="polite" className="text-caption text-secondary">
            Спрашиваем модель, обычно это меньше секунды…
          </p>
        )}
        {!llmBusy && llm.kind === "ok" && (
          <p aria-live="polite" className="text-caption text-success">
            Подсказка: {llm.category} — выбрано в поле «Категория», можно поменять.
          </p>
        )}
        {!llmBusy && (llm.kind === "none" || llm.kind === "empty" || llm.kind === "error" || llm.kind === "timeout") && (
          <p aria-live="polite" className={llm.kind === "error" || llm.kind === "timeout" ? "text-caption text-danger" : "text-caption text-secondary"}>
            {LLM_TEXT[llm.kind]}
          </p>
        )}
      </div>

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
