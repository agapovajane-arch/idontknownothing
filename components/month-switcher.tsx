import Link from "next/link";
import type { MonthRange } from "@/lib/month";

interface MonthSwitcherProps {
  month: MonthRange;
  basePath: string;
}

/** Переключение месяца стрелками: адрес ?month=YYYY-MM. */
export function MonthSwitcher({ month, basePath }: MonthSwitcherProps) {
  return (
    <div className="mt-1 flex items-center gap-2">
      <Link
        href={`${basePath}?month=${month.prev}`}
        aria-label="Предыдущий месяц"
        className="rounded-control px-2 text-body text-secondary hover:bg-muted hover:text-ink"
      >
        ←
      </Link>
      <p className="text-body text-secondary">{month.label}</p>
      <Link
        href={`${basePath}?month=${month.next}`}
        aria-label="Следующий месяц"
        className="rounded-control px-2 text-body text-secondary hover:bg-muted hover:text-ink"
      >
        →
      </Link>
    </div>
  );
}
