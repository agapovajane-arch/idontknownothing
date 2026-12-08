export interface MonthRange {
  /** YYYY-MM */
  key: string;
  /** Первый день месяца, YYYY-MM-DD */
  start: string;
  /** Первый день следующего месяца, YYYY-MM-DD */
  end: string;
  /** «Ноябрь 2026» */
  label: string;
  prev: string;
  next: string;
}

const pad = (n: number) => String(n).padStart(2, "0");
const monthNames = [
  "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
  "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь",
];

/** Сегодняшняя дата по Москве, YYYY-MM-DD. */
export function todayMoscow(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Moscow" }).format(now);
}

/** Месяц из адреса ?month=YYYY-MM, иначе текущий месяц по Москве. */
export function monthRange(param: string | undefined, now: Date = new Date()): MonthRange {
  const fallback = todayMoscow(now).slice(0, 7);
  const key = param && /^\d{4}-(0[1-9]|1[0-2])$/.test(param) ? param : fallback;
  const [year, month] = key.split("-").map(Number);
  const shift = (delta: number) => {
    const total = year * 12 + (month - 1) + delta;
    return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}`;
  };
  return {
    key,
    start: `${key}-01`,
    end: `${shift(1)}-01`,
    label: `${monthNames[month - 1]} ${year}`,
    prev: shift(-1),
    next: shift(1),
  };
}
