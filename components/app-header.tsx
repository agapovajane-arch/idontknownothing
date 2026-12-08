import Link from "next/link";
import { signOut } from "@/app/login/actions";
import type { CurrentUser } from "@/lib/auth";
import { cn } from "@/lib/utils";

export type AppSection = "operations" | "summary" | "new" | "admin";

interface AppHeaderProps {
  current: AppSection;
  user: CurrentUser;
}

export function AppHeader({ current, user }: AppHeaderProps) {
  const links: { href: string; label: string; section: AppSection }[] = [
    { href: "/", label: "Операции", section: "operations" },
    { href: "/summary", label: "Сводка", section: "summary" },
  ];
  // Ссылку видит только администратор, но доступ проверяет база: admin_user_stats() и RLS.
  if (user.role === "admin") links.push({ href: "/admin", label: "Админка", section: "admin" });

  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 sm:px-6">
        <Link href="/" className="text-title font-semibold text-primary">
          Копилка
        </Link>
        <div className="flex min-w-0 items-center gap-4 sm:order-last">
          <p className="min-w-0 truncate text-caption text-secondary" title={user.email}>
            {user.email}
            {user.role === "admin" ? " · администратор" : ""}
          </p>
          <form action={signOut}>
            <button type="submit" className="text-body text-secondary underline underline-offset-4 hover:text-ink">
              Выйти
            </button>
          </form>
        </div>
        <nav aria-label="Разделы" className="flex w-full gap-4 sm:w-auto sm:gap-6">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={current === link.section ? "page" : undefined}
              className={cn(
                "text-body",
                current === link.section
                  ? "font-semibold text-ink underline underline-offset-4"
                  : "text-secondary hover:text-ink",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
