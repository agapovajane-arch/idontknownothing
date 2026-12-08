export type DataState = "success" | "loading" | "empty" | "error";

const DATA_STATES: DataState[] = ["success", "loading", "empty", "error"];

/** Состояние экрана из адреса: ?state=loading|empty|error, иначе успех. */
export function readDataState(value: string | string[] | undefined): DataState {
  const raw = Array.isArray(value) ? value[0] : value;
  return DATA_STATES.includes(raw as DataState) ? (raw as DataState) : "success";
}
