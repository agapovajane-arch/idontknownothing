import Link from "next/link";
import { cn } from "@/lib/utils";

export type AppSection = "operations" | "summary" | "new";

interface AppHeaderProps {
  current: AppSection;
}

const links: { href: string; label: string; section: AppSection }[] = [
  { href: "/", label: "Операции", section: "operations" },
  { href: "/summary", label: "Сводка", section: "summary" },
];

export function AppHeader({ current }: AppHeaderProps) {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link href="/" className="text-title font-semibold text-primary">
          Копилка
        </Link>
        <nav aria-label="Разделы" className="flex gap-4 sm:gap-6">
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
