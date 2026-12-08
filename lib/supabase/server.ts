import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseConfig } from "@/lib/supabase/config";

/**
 * Клиент Supabase для серверных компонентов и server actions.
 * Работает с токеном вошедшего пользователя, поэтому все запросы проходят через RLS.
 * Возвращает null, если переменные окружения не заданы (например, в CI).
 */
export async function createClient() {
  // cookies() вызывается первым: страницы с данными пользователя всегда динамические.
  const cookieStore = await cookies();
  const config = supabaseConfig();
  if (!config) return null;
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Из серверного компонента cookies менять нельзя — сессию обновляет proxy.ts.
        }
      },
    },
  });
}
