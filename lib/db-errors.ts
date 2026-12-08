/** Ошибка от Supabase (PostgREST / Auth) в том виде, в каком её отдаёт supabase-js. */
export interface DbErrorLike {
  code?: string;
  message?: string;
}

const KOPILKA_MESSAGES: Record<string, string> = {
  "kopilka:category_type_mismatch":
    "Категория не подходит к типу операции. Выберите категорию расхода для расхода и дохода для дохода.",
  "kopilka:category_not_found": "Такой категории больше нет. Обновите страницу и выберите другую.",
  "kopilka:date_in_future": "Дата не может быть позже завтрашнего дня. Исправьте дату и сохраните ещё раз.",
  "kopilka:date_too_old": "Дата слишком давняя — укажите дату не раньше 2000 года.",
  "kopilka:admin_only": "Этот раздел доступен только администратору.",
};

/**
 * Переводит ошибку базы на язык интерфейса и подсказывает, что делать.
 * Сырой текст базы (violates, duplicate key, PGRST…) пользователю не показывается.
 */
export function toUserMessage(error: DbErrorLike | null | undefined): string {
  if (!error) return "Что-то пошло не так. Попробуйте ещё раз.";
  const message = error.message ?? "";
  for (const [key, text] of Object.entries(KOPILKA_MESSAGES)) {
    if (message.includes(key)) return text;
  }
  switch (error.code) {
    case "23514":
      return "Сумма должна быть от 0,01 до 1 000 000 000 ₽, комментарий — до 200 символов. Исправьте и сохраните ещё раз.";
    case "23502":
      return "Заполните все обязательные поля и сохраните ещё раз.";
    case "23503":
      return "Категория не найдена. Обновите страницу и выберите категорию из списка.";
    case "42501":
      return "Нет прав на это действие. Войдите заново и попробуйте ещё раз.";
    case "PGRST116":
      return "Операция не найдена — возможно, её уже удалили. Вернитесь к списку операций.";
    case "PGRST301":
    case "PGRST303":
      return "Сессия истекла. Войдите заново.";
  }
  if (/fetch|network|timeout|ECONN/i.test(message)) {
    return "Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.";
  }
  return "Сервер не смог выполнить запрос. Попробуйте ещё раз через минуту.";
}

/**
 * Пишет ошибку базы в лог сервера (на проде — Vercel → Logs) с местом, где она случилась.
 * Только код и текст ошибки Postgres/PostgREST — без сумм, комментариев и email пользователя.
 */
export function logDbError(where: string, error: DbErrorLike): void {
  console.error(`[kopilka] ${where} failed: code=${error.code ?? "-"} message=${error.message ?? "-"}`);
}

/** Ошибки входа и регистрации Supabase Auth. */
export function toAuthMessage(error: DbErrorLike | null | undefined): string {
  const code = error?.code ?? "";
  if (code === "invalid_credentials") return "Неверный email или пароль. Проверьте раскладку и попробуйте ещё раз.";
  if (code === "user_already_exists" || code === "email_exists")
    return "Пользователь с таким email уже есть. Войдите вместо регистрации.";
  if (code === "weak_password") return "Пароль слишком простой: нужно не меньше 8 символов.";
  if (code === "email_not_confirmed") return "Email не подтверждён. Откройте письмо от Supabase и перейдите по ссылке.";
  if (code === "email_address_invalid")
    return "Такой email не принимается. Укажите настоящий адрес, например на gmail.com или yandex.ru.";
  if (code === "signup_disabled" || code === "email_provider_disabled") return "Регистрация сейчас отключена. Обратитесь к администратору.";
  if (code === "over_email_send_rate_limit")
    return "Сервис временно не может отправить письмо подтверждения. Попробуйте позже.";
  if (code === "over_request_rate_limit")
    return "Слишком много попыток. Подождите минуту и попробуйте снова.";
  return toUserMessage(error);
}
