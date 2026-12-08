import { LoginForm } from "@/components/login-form";

/** Экран «Вход»: вход и регистрация по email и паролю через Supabase Auth. */
export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-8 sm:px-6">
      <p className="text-title font-semibold text-primary">Копилка</p>
      <h1 className="mt-4 text-display font-semibold">Вход</h1>
      <p className="mt-1 text-body text-secondary">Сколько пришло, сколько ушло и на что.</p>
      <div className="mt-8">
        <LoginForm />
      </div>
    </main>
  );
}
