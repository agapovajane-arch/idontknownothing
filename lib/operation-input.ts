import { parseRubToKopecks, type OperationType } from "@/lib/money";

export interface OperationInput {
  amount_kopecks: number;
  type: OperationType;
  category_id: string;
  date: string;
  comment: string | null;
}

export type FieldErrors = Partial<Record<"amount" | "type" | "category" | "date" | "comment", string>>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Проверка полей формы. Та же логика работает в браузере (до отправки) и в server action.
 * Последняя линия защиты — ограничения и триггер в базе: их не обойти прямым запросом к API.
 */
export function validateOperation(form: {
  amount: string;
  type: string;
  categoryId: string;
  date: string;
  comment: string;
}): { input: OperationInput; errors: null } | { input: null; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const kopecks = parseRubToKopecks(form.amount);
  if (kopecks === null) errors.amount = "Введите сумму больше нуля, например 1 500 или 249,90";
  if (form.type !== "income" && form.type !== "expense") errors.type = "Выберите, доход это или расход";
  if (!UUID.test(form.categoryId)) errors.category = "Выберите категорию из списка";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) errors.date = "Укажите дату операции";
  const comment = form.comment.trim();
  if (comment.length > 200) errors.comment = `Комментарий длиннее 200 символов (сейчас ${comment.length})`;

  if (Object.keys(errors).length > 0 || kopecks === null) return { input: null, errors };
  return {
    input: {
      amount_kopecks: kopecks,
      type: form.type as OperationType,
      category_id: form.categoryId,
      date: form.date,
      comment: comment || null,
    },
    errors: null,
  };
}
