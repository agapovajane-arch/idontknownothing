import type { Operation, OperationType } from "@/lib/money";
import type { MonthRange } from "@/lib/month";
import { createClient } from "@/lib/supabase/server";
import { logDbError, type DbErrorLike } from "@/lib/db-errors";

export interface Category {
  id: string;
  name: string;
  kind: OperationType;
}

/** Операция из базы: к модели экрана добавлен id категории для формы редактирования. */
export interface StoredOperation extends Operation {
  categoryId: string;
}

type Result<T> = { data: T; error: null } | { data: null; error: DbErrorLike };

interface OperationRow {
  id: string;
  amount_kopecks: number;
  type: OperationType;
  category_id: string;
  date: string;
  comment: string | null;
  categories: { name: string } | null;
}

const SELECT = "id, amount_kopecks, type, category_id, date, comment, categories(name)";

function toOperation(row: OperationRow): StoredOperation {
  return {
    id: row.id,
    amountKopecks: Number(row.amount_kopecks),
    type: row.type,
    category: row.categories?.name ?? "Без категории",
    categoryId: row.category_id,
    date: row.date,
    comment: row.comment ?? undefined,
  };
}

const NO_DB: DbErrorLike = { code: "no_config", message: "network: Supabase не настроен" };

/** Операции текущего пользователя за месяц. Чужие строки отсекает RLS. */
export async function listOperations(month: MonthRange): Promise<Result<StoredOperation[]>> {
  const supabase = await createClient();
  if (!supabase) return { data: null, error: NO_DB };
  const { data, error } = await supabase
    .from("operations")
    .select(SELECT)
    .gte("date", month.start)
    .lt("date", month.end)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false })
    .returns<OperationRow[]>();
  if (error) {
    logDbError("listOperations", error);
    return { data: null, error };
  }
  return { data: data.map(toOperation), error: null };
}

export async function getOperation(id: string): Promise<Result<StoredOperation | null>> {
  const supabase = await createClient();
  if (!supabase) return { data: null, error: NO_DB };
  const { data, error } = await supabase
    .from("operations")
    .select(SELECT)
    .eq("id", id)
    .maybeSingle<OperationRow>();
  if (error) {
    logDbError("getOperation", error);
    return { data: null, error };
  }
  return { data: data ? toOperation(data) : null, error: null };
}

export async function listCategories(): Promise<Result<Category[]>> {
  const supabase = await createClient();
  if (!supabase) return { data: null, error: NO_DB };
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, kind")
    .order("name")
    .returns<Category[]>();
  if (error) {
    logDbError("listCategories", error);
    return { data: null, error };
  }
  return { data, error: null };
}
