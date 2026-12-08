"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logDbError, toUserMessage } from "@/lib/db-errors";
import { validateOperation, type FieldErrors } from "@/lib/operation-input";
import { createClient } from "@/lib/supabase/server";

export interface OperationFormState {
  fieldErrors?: FieldErrors;
  /** Ошибка сервера на языке интерфейса. */
  serverError?: string;
  /** Что ввёл пользователь — чтобы не потерять данные при ошибке. */
  values?: Record<string, string>;
}

function readForm(formData: FormData) {
  return {
    amount: String(formData.get("amount") ?? ""),
    type: String(formData.get("type") ?? ""),
    categoryId: String(formData.get("category") ?? ""),
    date: String(formData.get("date") ?? ""),
    comment: String(formData.get("comment") ?? ""),
  };
}

function valuesOf(form: ReturnType<typeof readForm>) {
  return {
    amount: form.amount,
    type: form.type,
    category: form.categoryId,
    date: form.date,
    comment: form.comment,
  };
}

/** Создание операции. owner_id ставит база (default auth.uid() и триггер). */
export async function createOperation(
  _prev: OperationFormState,
  formData: FormData,
): Promise<OperationFormState> {
  const form = readForm(formData);
  const checked = validateOperation(form);
  if (!checked.input) return { fieldErrors: checked.errors, values: valuesOf(form) };

  const supabase = await createClient();
  if (!supabase) return { serverError: toUserMessage({ message: "network" }), values: valuesOf(form) };
  const { error } = await supabase.from("operations").insert(checked.input);
  if (error) logDbError("createOperation", error);
  if (error) return { serverError: toUserMessage(error), values: valuesOf(form) };

  revalidatePath("/", "layout");
  redirect(`/?month=${checked.input.date.slice(0, 7)}&saved=created`);
}

/** Изменение своей операции. Чужую RLS не найдёт — вернётся 0 строк. */
export async function updateOperation(
  id: string,
  _prev: OperationFormState,
  formData: FormData,
): Promise<OperationFormState> {
  const form = readForm(formData);
  const checked = validateOperation(form);
  if (!checked.input) return { fieldErrors: checked.errors, values: valuesOf(form) };

  const supabase = await createClient();
  if (!supabase) return { serverError: toUserMessage({ message: "network" }), values: valuesOf(form) };
  const { data, error } = await supabase
    .from("operations")
    .update(checked.input)
    .eq("id", id)
    .select("id");
  if (error) logDbError("updateOperation", error);
  if (error) return { serverError: toUserMessage(error), values: valuesOf(form) };
  if (!data || data.length === 0) {
    return { serverError: toUserMessage({ code: "PGRST116" }), values: valuesOf(form) };
  }

  revalidatePath("/", "layout");
  redirect(`/?month=${checked.input.date.slice(0, 7)}&saved=updated`);
}

export interface DeleteState {
  serverError?: string;
}

/** Удаление своей операции (строка удаляется). */
export async function deleteOperation(id: string, _prev: DeleteState): Promise<DeleteState> {
  const supabase = await createClient();
  if (!supabase) return { serverError: toUserMessage({ message: "network" }) };
  const { data, error } = await supabase.from("operations").delete().eq("id", id).select("date");
  if (error) logDbError("deleteOperation", error);
  if (error) return { serverError: toUserMessage(error) };
  if (!data || data.length === 0) return { serverError: toUserMessage({ code: "PGRST116" }) };

  revalidatePath("/", "layout");
  redirect(`/?month=${String(data[0].date).slice(0, 7)}&saved=deleted`);
}
