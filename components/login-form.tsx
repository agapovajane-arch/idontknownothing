"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { authenticate } from "@/app/login/actions";

/** Вход или регистрация. Ошибки Supabase Auth показываются по-русски. */
export function LoginForm() {
  const [state, formAction, pending] = useActionState(authenticate, {});
  const [mode, setMode] = useState<"signin" | "signup">("signin");

  return (
    <form
      action={formAction}
      noValidate
      className="flex flex-col gap-6 rounded-card border border-line bg-surface p-4 shadow-card sm:p-6"
    >
      <input type="hidden" name="mode" value={mode} />
      {state.error && (
        <p role="alert" className="rounded-control border border-danger p-4 text-body text-danger">
          {state.error}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="text-caption text-secondary">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.email}
          aria-invalid={state.fieldErrors?.email ? true : undefined}
          className="text-body aria-[invalid=true]:border-danger"
        />
        {state.fieldErrors?.email && (
          <p className="text-caption text-danger">{state.fieldErrors.email}</p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="text-caption text-secondary">
          Пароль
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          aria-invalid={state.fieldErrors?.password ? true : undefined}
          className="text-body aria-[invalid=true]:border-danger"
        />
        {state.fieldErrors?.password && (
          <p className="text-caption text-danger">{state.fieldErrors.password}</p>
        )}
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Подождите…" : mode === "signin" ? "Войти" : "Зарегистрироваться"}
      </Button>
      <button
        type="button"
        onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
        className="text-body text-secondary underline underline-offset-4 hover:text-ink"
      >
        {mode === "signin" ? "Нет аккаунта? Зарегистрироваться" : "Уже есть аккаунт? Войти"}
      </button>
    </form>
  );
}
