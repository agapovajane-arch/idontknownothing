import { supabaseConfig } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

/**
 * Проверка сервера и подключения к Supabase. Адрес и ключ не показываются —
 * только статус: настроено ли, похож ли адрес на API Supabase и отвечает ли Auth.
 */
export async function GET() {
  return Response.json({
    ok: true,
    layer: "server",
    message: "Запрос прошёл от браузера до серверного маршрута",
    supabase: await supabaseStatus(),
  });
}

async function supabaseStatus(): Promise<string> {
  const config = supabaseConfig();
  if (!config) return "не настроено: переменные пустые или неверного формата (подробности в логах сервера)";
  if (!new URL(config.url).hostname.endsWith(".supabase.co")) {
    return "адрес не похож на API Supabase: нужен Project URL вида https://<проект>.supabase.co, а не ссылка на панель";
  }
  try {
    const res = await fetch(`${config.url}/auth/v1/settings`, {
      headers: { apikey: config.key },
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (res.ok) return "ok";
    if (res.status === 401 || res.status === 403) return `ключ не подошёл (HTTP ${res.status}): проверьте publishable key`;
    return `Auth ответил HTTP ${res.status}`;
  } catch {
    return "Supabase не отвечает по этому адресу";
  }
}
