import Link from "next/link";
import { Button } from "@/components/ui/button";

interface SkeletonListProps {
  /** Сколько строк-заглушек показать. */
  rows?: number;
  label: string;
}

/** Загрузка: серые заглушки на месте будущих строк. */
export function SkeletonList({ rows = 4, label }: SkeletonListProps) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-2">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="flex animate-pulse items-center justify-between gap-4 rounded-card border border-line bg-surface p-4"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="h-4 w-1/3 rounded-control bg-muted" />
            <div className="h-4 w-1/2 rounded-control bg-muted" />
          </div>
          <div className="h-4 w-20 rounded-control bg-muted" />
        </div>
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}

interface StateMessageProps {
  title: string;
  hint: string;
  actionLabel: string;
  actionHref: string;
  tone?: "empty" | "error";
}

/** Пусто или ошибка: что случилось, что делать и кнопка следующего действия. */
export function StateMessage({
  title,
  hint,
  actionLabel,
  actionHref,
  tone = "empty",
}: StateMessageProps) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={
        tone === "error"
          ? "flex flex-col items-center gap-4 rounded-card border border-danger bg-surface p-6 text-center"
          : "flex flex-col items-center gap-4 rounded-card bg-muted p-6 text-center"
      }
    >
      <div className="flex flex-col gap-1">
        <p
          className={
            tone === "error"
              ? "text-body font-semibold text-danger"
              : "text-body font-semibold text-ink"
          }
        >
          {title}
        </p>
        <p className="text-caption text-secondary">{hint}</p>
      </div>
      <Button asChild variant={tone === "error" ? "outline" : "default"}>
        <Link href={actionHref}>{actionLabel}</Link>
      </Button>
    </div>
  );
}
