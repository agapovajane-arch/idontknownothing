import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AppRole = "user" | "admin";

export interface CurrentUser {
  id: string;
  email: string;
  role: AppRole;
}

/**
 * Текущий пользователь и его роль. Роль читается из таблицы profiles,
 * которую пользователь изменить не может (нет grant на update).
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("email, role")
    .eq("id", auth.user.id)
    .maybeSingle();
  return {
    id: auth.user.id,
    email: profile?.email ?? auth.user.email ?? "",
    role: profile?.role === "admin" ? "admin" : "user",
  };
}

/** Для страниц продукта: без входа — на /login. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
