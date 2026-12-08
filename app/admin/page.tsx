import { AppHeader } from "@/components/app-header";
import { StateMessage } from "@/components/states";
import { requireUser } from "@/lib/auth";
import { toUserMessage } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";

interface UserStat {
  email: string;
  role: "user" | "admin";
  operations_count: number;
  created_at: string;
}

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Moscow",
});

/**
 * Админка: пользователи и число их операций, без сумм.
 * Право проверяет база: admin_user_stats() отвечает 42501 всем, кроме администратора,
 * поэтому обычный пользователь не получит данные, даже открыв /admin по адресу.
 */
export default async function AdminPage() {
  const user = await requireUser();
  const supabase = await createClient();
  const response = supabase
    ? await supabase.rpc("admin_user_stats")
    : { data: null, error: { message: "network" } };
  const result = {
    data: (response.data as UserStat[] | null) ?? null,
    error: response.error as { code?: string; message?: string } | null,
  };
  const forbidden = result.error?.code === "42501";

  return (
    <>
      <AppHeader current="admin" user={user} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <h1 className="text-display font-semibold">Админка</h1>
        <p className="mt-1 text-body text-secondary">Пользователи и число операций — без сумм</p>

        <div className="mt-8">
          {forbidden && (
            <StateMessage
              tone="error"
              title="Раздел только для администратора"
              hint="У вашей учётной записи роль «пользователь». Вернитесь к своим операциям."
              actionLabel="К операциям"
              actionHref="/"
            />
          )}
          {result.error && !forbidden && (
            <StateMessage
              tone="error"
              title="Не удалось загрузить пользователей"
              hint={toUserMessage(result.error)}
              actionLabel="Повторить"
              actionHref="/admin"
            />
          )}
          {result.data && result.data.length === 0 && (
            <StateMessage
              title="Пользователей пока нет"
              hint="Они появятся здесь после первой регистрации."
              actionLabel="К операциям"
              actionHref="/"
            />
          )}
          {result.data && result.data.length > 0 && (
            <ul
              aria-label="Пользователи"
              className="divide-y divide-line rounded-card border border-line bg-surface shadow-card"
            >
              {result.data.map((row) => (
                <li key={row.email} className="flex items-center justify-between gap-4 p-4">
                  <div className="min-w-0">
                    <p className="truncate text-body font-semibold">{row.email}</p>
                    <p className="text-caption text-secondary">
                      {row.role === "admin" ? "администратор" : "пользователь"} · с{" "}
                      {dateFormatter.format(new Date(row.created_at))}
                    </p>
                  </div>
                  <p className="shrink-0 text-body whitespace-nowrap text-ink">
                    {row.operations_count} опер.
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </>
  );
}
