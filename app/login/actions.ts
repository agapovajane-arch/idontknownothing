"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { toAuthMessage } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";

export interface LoginState {
  error?: string;
  fieldErrors?: { email?: string; password?: string };
  email?: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function authenticate(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const mode = formData.get("mode") === "signup" ? "signup" : "signin";

  const fieldErrors: LoginState["fieldErrors"] = {};
  if (!EMAIL.test(email)) fieldErrors.email = "Введите email в виде name@example.com";
  if (password.length < 8) fieldErrors.password = "Пароль — не меньше 8 символов";
  if (fieldErrors.email || fieldErrors.password) return { fieldErrors, email };

  const supabase = await createClient();
  if (!supabase) return { error: toAuthMessage({ message: "network" }), email };

  const { data, error } =
    mode === "signup"
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    // В лог сервера — только код и статус, без email и пароля.
    console.error(`[auth] ${mode} failed: code=${error.code ?? "-"} status=${error.status ?? "-"}`);
    return { error: toAuthMessage(error), email };
  }
  if (mode === "signup" && !data.session) {
    return {
      error: "Аккаунт создан. Подтвердите email по ссылке из письма, затем войдите.",
      email,
    };
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase?.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
