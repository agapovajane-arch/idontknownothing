"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { formatSignedAmount, parseRubToKopecks, type Operation } from "@/lib/money";

export type FormState = "idle" | "error" | "success";

const categories = ["Продукты", "Транспорт", "Жильё", "Кафе", "Зарплата", "Подработка", "Другое"];

interface OperationFormProps {
  /** Состояние отправки из адреса: ?state=error|success. */
  state: FormState;
  /** Что сохранили — показывается в состоянии успеха. */
  saved: Operation;
}

/** Форма «Новая операция». На моках: сохранение не уходит на сервер, а показывает результат. */
export function OperationForm({ state, saved }: OperationFormProps) {
  const router = useRouter();
  const [amountError, setAmountError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const kopecks = parseRubToKopecks(String(data.get("amount") ?? ""));
    if (kopecks === null) {
      setAmountError("Введите сумму больше нуля, например 1 500 или 249,90");
      return;
    }
    setAmountError(null);
    const params = new URLSearchParams({
      state: "success",
      amount: String(kopecks),
      type: String(data.get("type")),
      category: String(data.get("category")),
    });
    router.push(`/operations/new?${params.toString()}`);
  }

  if (state === "success") {
    return <SuccessMessage saved={saved} />;
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-6 rounded-card border border-line bg-surface p-4 shadow-card sm:p-6"
    >
      {state === "error" && (
        <div role="alert" className="rounded-control border border-danger p-4">
          <p className="text-body font-semibold text-danger">Не удалось сохранить операцию</p>
          <p className="mt-1 text-caption text-secondary">
            Данные формы на месте. Проверьте интернет и нажмите «Сохранить» ещё раз.
          </p>
        </div>
      )}

      <fieldset className="flex flex-col gap-2">
        <legend className="text-caption text-secondary">Тип</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <label className="flex cursor-pointer items-center gap-2 rounded-control border border-line p-4 text-body has-[:checked]:border-primary has-[:checked]:bg-muted">
            <input type="radio" name="type" value="expense" defaultChecked className="w-auto" />
            Расход
          </label>
          <label className="flex cursor-pointer items-center gap-2 rounded-control border border-line p-4 text-body has-[:checked]:border-primary has-[:checked]:bg-muted">
            <input type="radio" name="type" value="income" className="w-auto" />
            Доход
          </label>
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <label htmlFor="amount" className="text-caption text-secondary">
          Сумма, ₽
        </label>
        <input
          id="amount"
          name="amount"
          inputMode="decimal"
          autoComplete="off"
          placeholder="1 500,00"
          aria-invalid={amountError ? true : undefined}
          aria-describedby={amountError ? "amount-error" : undefined}
          className="text-body aria-[invalid=true]:border-danger"
        />
        {amountError && (
          <p id="amount-error" className="text-caption text-danger">
            {amountError}
          </p>
        )}
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="category" className="text-caption text-secondary">
            Категория
          </label>
          <select id="category" name="category" defaultValue="Продукты" className="text-body">
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="date" className="text-caption text-secondary">
            Дата
          </label>
          <input id="date" name="date" type="date" defaultValue="2026-11-15" className="text-body" />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="comment" className="text-caption text-secondary">
          Комментарий <span className="text-secondary">(необязательно)</span>
        </label>
        <input id="comment" name="comment" placeholder="Например, Пятёрочка, молоко" className="text-body" />
      </div>

      <div className="flex flex-col-reverse gap-4 sm:flex-row sm:justify-end">
        <Button asChild variant="outline">
          <Link href="/">Отмена</Link>
        </Button>
        <Button type="submit">Сохранить</Button>
      </div>
    </form>
  );
}

function SuccessMessage({ saved }: { saved: Operation }) {
  return (
    <div
      role="status"
      className="flex flex-col items-center gap-4 rounded-card border border-line bg-surface p-6 text-center shadow-card"
    >
      <div className="flex flex-col gap-1">
        <p className="text-body font-semibold text-success">Операция добавлена</p>
        <p className="text-caption text-secondary">
          {saved.category} · {formatSignedAmount(saved)} — уже в итоге за ноябрь
        </p>
      </div>
      <div className="flex w-full flex-col gap-4 sm:w-auto sm:flex-row">
        <Button asChild>
          <Link href="/">К операциям</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/operations/new">Добавить ещё</Link>
        </Button>
      </div>
    </div>
  );
}
