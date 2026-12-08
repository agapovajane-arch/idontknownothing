/**
 * Адрес проекта и publishable key — единственные ключи Supabase, которые видит браузер.
 * Secret key (sb_secret_… / service_role) в приложении не используется вовсе.
 *
 * Значения проверяются: кривая переменная в Vercel (кавычки, пробел, адрес без https://,
 * перепутанные местами переменные) раньше роняла proxy.ts — и весь сайт отвечал 500.
 * Теперь приложение работает как «без базы», а в лог сервера пишется, какая переменная не так.
 * Сами значения в лог не попадают.
 */
export function supabaseConfig(): { url: string; key: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    const missing = [!url && "NEXT_PUBLIC_SUPABASE_URL", !key && "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"].filter(Boolean);
    console.error(`[kopilka] supabaseConfig failed: не заданы ${missing.join(", ")}. Добавьте их в Vercel → Settings → Environment Variables (Production и Preview) и сделайте Redeploy.`);
    return null;
  }

  const problems = [
    !isHttpsUrl(url) && "NEXT_PUBLIC_SUPABASE_URL не похож на адрес вида https://<проект>.supabase.co",
    !/^(sb_publishable_|eyJ)[\w.-]+$/.test(key) &&
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY не похож на publishable key (sb_publishable_…)",
  ].filter(Boolean);
  if (problems.length > 0) {
    console.error(`[kopilka] supabaseConfig failed: ${problems.join("; ")}. Проверьте Vercel → Settings → Environment Variables: без кавычек и пробелов.`);
    return null;
  }
  return { url, key };
}

function isHttpsUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost";
  } catch {
    return false;
  }
}
