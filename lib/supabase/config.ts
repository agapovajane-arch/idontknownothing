/**
 * Адрес проекта и publishable key — единственные ключи Supabase, которые видит браузер.
 * Secret key (sb_secret_… / service_role) в приложении не используется вовсе.
 */
export function supabaseConfig(): { url: string; key: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return { url, key };
}
