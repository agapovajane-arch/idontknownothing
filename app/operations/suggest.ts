"use server";

import { getCurrentUser } from "@/lib/auth";
import { suggestCategory, type SuggestResult } from "@/lib/llm/category";
import type { OperationType } from "@/lib/money";
import { listCategories } from "@/lib/operations";

/**
 * Подсказка категории для формы операции. Ключ модели читается только здесь, на сервере.
 * Возвращает id и название категории — форма ставит её в список, сохраняет пользователь сам.
 */
export async function suggestCategoryAction(
  type: OperationType,
  comment: string,
): Promise<SuggestResult & { categoryId?: string }> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", reason: "нет входа" };

  const { data: categories, error } = await listCategories();
  if (error || !categories) return { status: "error", reason: "категории не загрузились" };
  const options = categories.filter((c) => c.kind === type);

  const result =
    process.env.LLM_MODE === "fixture"
      ? fixture(comment, options.map((c) => c.name))
      : await suggestCategory({
          comment,
          categories: options.map((c) => c.name),
          apiKey: process.env.OPENROUTER_API_KEY,
          model: process.env.OPENROUTER_MODEL,
        });

  if (result.status === "error" || result.status === "timeout") {
    // Текст комментария в лог не пишем — только исход.
    console.error(`[kopilka] suggestCategory failed: ${result.status}${"reason" in result ? ` ${result.reason}` : ""}`);
  }
  // Сырой ответ модели в браузер не отдаём — только название из справочника или статус.
  if (result.status === "ok") {
    return { status: "ok", category: result.category, categoryId: options.find((c) => c.name === result.category)?.id };
  }
  if (result.status === "none") return { status: "none" };
  return result;
}

/** Для e2e (LLM_MODE=fixture): без обращения к модели, предсказуемый ответ. */
function fixture(comment: string, names: string[]): SuggestResult {
  if (!comment.trim()) return { status: "empty" };
  if (/молоко|пятёрочка/i.test(comment) && names.includes("Продукты")) return { status: "ok", category: "Продукты" };
  return { status: "none" };
}
