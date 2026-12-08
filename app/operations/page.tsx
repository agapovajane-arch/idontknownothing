import { redirect } from "next/navigation";

/** Экран «Операции» переехал на главную; старый адрес из КТ-1 ведёт туда же. */
export default function OperationsRedirect() {
  redirect("/");
}
