import { formatSignedAmount, type Operation } from "@/lib/money";

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

interface OperationRowProps {
  operation: Operation;
}

/** Строка списка: категория, дата с комментарием и сумма со знаком. */
export function OperationRow({ operation }: OperationRowProps) {
  const isIncome = operation.type === "income";
  return (
    <li className="flex items-center justify-between gap-4 p-4">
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
    </li>
  );
}
