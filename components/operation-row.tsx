import Link from "next/link";
import { formatSignedAmount, type Operation } from "@/lib/money";

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

interface OperationRowProps {
  operation: Operation;
  /** Если задан — строка ведёт на изменение операции. */
  href?: string;
}

/** Строка списка: категория, дата с комментарием и сумма со знаком. */
export function OperationRow({ operation, href }: OperationRowProps) {
  const isIncome = operation.type === "income";
  const content = (
    <>
      <div className="min-w-0">
        <p className="truncate text-body font-semibold">{operation.category}</p>
        <p className="truncate text-caption text-secondary">
          {dateFormatter.format(new Date(operation.date))}
          {operation.comment ? ` · ${operation.comment}` : ""}
        </p>
      </div>
      <p
        className={
          isIncome
            ? "shrink-0 text-body font-semibold whitespace-nowrap text-success"
            : "shrink-0 text-body font-semibold whitespace-nowrap text-danger"
        }
      >
        {formatSignedAmount(operation)}
      </p>
    </>
  );
  return (
    <li>
      {href ? (
        <Link
          href={href}
          aria-label={`Изменить: ${operation.category}, ${formatSignedAmount(operation)}`}
          className="flex items-center justify-between gap-4 p-4 hover:bg-muted"
        >
          {content}
        </Link>
      ) : (
        <div className="flex items-center justify-between gap-4 p-4">{content}</div>
      )}
    </li>
  );
}
