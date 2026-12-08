# Визуальные правила «Копилки»

UI-kit: [Копилка — UI-kit в Figma](https://www.figma.com/design/bHf7Cag27Vow7ughrn0GDH), версия от 8 декабря 2026. Токены лежат в `app/globals.css` в блоке `@theme`. Имя переменной в Figma совпадает с CSS-переменной: `color/primary` → `--color-primary` → классы `bg-primary`, `text-primary`, `border-primary`.

## Токены

| Токен | Значение | Стиль в UI-kit | Класс Tailwind |
| --- | --- | --- | --- |
| --color-primary | #2F6B4F | color/primary | bg-primary, text-primary |
| --color-primary-hover | #24533D | color/primary-hover | hover:bg-primary-hover |
| --color-on-primary | #FFFFFF | color/on-primary | text-on-primary |
| --color-canvas | #F5F6F3 | color/canvas | bg-canvas (фон страницы) |
| --color-surface | #FFFFFF | color/surface | bg-surface |
| --color-muted | #ECEFE9 | color/muted | bg-muted |
| --color-line | #D6DCD3 | color/line | border-line, divide-line |
| --color-ink | #1D2621 | color/ink | text-ink |
| --color-secondary | #5B6760 | color/secondary | text-secondary |
| --color-success | #1F7A4D | color/success | text-success (доход) |
| --color-danger | #B3261E | color/danger | text-danger (расход, ошибка) |
| --font-sans | Inter | шрифт Inter | font-sans (по умолчанию) |
| --text-display | 2.5rem / 3rem | text/display · Inter Semi Bold 40/48 | text-display |
| --text-title | 1.5rem / 2rem | text/title · Inter Semi Bold 24/32 | text-title |
| --text-body | 1rem / 1.5rem | text/body · Inter Regular 16/24 | text-body |
| --text-caption | 0.875rem / 1.25rem | text/caption · Inter Regular 14/20 | text-caption |
| --radius-control | 10px | radius/control | rounded-control |
| --radius-card | 16px | radius/card | rounded-card |
| --radius-full | 9999px | radius/full | rounded-full |
| --spacing | 4px (шаг) | spacing/1…spacing/8 = 4 / 8 / 16 / 24 / 32 | p-1, p-2, p-4, p-6, p-8 |
| --shadow-card | 0 4px 16px rgb(29 38 33 / 0.06) | effect style shadow/card | shadow-card |

Расхождения с UI-kit. В Figma нет стиля ширины поля ввода и внутренних отступов поля, поэтому их задаёт базовый стиль `input` в `app/globals.css`: рамка `--color-line`, радиус `--radius-control`, отступ 10 × 12 px. Насыщенность (font-weight) задают классы `font-semibold` и `font-normal`, как в UI-kit: Semi Bold и Regular.

## Правила
1. Экран собирается из компонентов `components/`: кнопка — `Button`, карточка — `rounded-card border border-line bg-surface shadow-card`, состояния — компоненты из `components/states.tsx`.
2. Сетка страницы: `mx-auto max-w-3xl px-4 sm:px-6`, сверху `py-8 sm:py-12`. Вертикальные интервалы между блоками — `mt-6` или `mt-8`.
3. Отступы только из шкалы 4 / 8 / 16 / 24 / 32 px: классы `*-1`, `*-2`, `*-4`, `*-6`, `*-8`. Исключения — `gap-3` и `py-3` внутри строки списка.
4. Иерархия текста: один `text-display` на экран (заголовок), `text-title` для итогов и подзаголовков, `text-body` для основного текста, `text-caption text-secondary` для дат и подписей.
5. Доход — `text-success` со знаком «+», расход — `text-danger` со знаком «−». Цвет никогда не единственный признак: знак обязателен.
6. Одна основная кнопка (`Button` variant default) на экран. Остальные действия — `variant="outline"` или ссылки.
7. Адаптив mobile-first: база — 375 px, `sm:` с 640 px, `lg:` с 1024 px. Длинный текст в строке обрезается с многоточием (`truncate` и `min-w-0`), а не уходит за край.
8. У каждого экрана, который загружает данные, есть состояния загрузки, пустоты, ошибки и успеха. Включаются параметром `?state=loading|empty|error`. В пустом состоянии и в ошибке всегда есть кнопка следующего действия.

## Запреты (проверяются по diff)
1. Не писать цвета в обход токенов: никаких `#hex`, `rgb()`, `bg-[#…]` и классов палитры Tailwind (`bg-zinc-100`, `text-emerald-700`) в компонентах.
2. Не использовать произвольные значения в квадратных скобках для размера, радиуса и тени: `text-[15px]`, `rounded-[12px]`, `shadow-[…]`. Стандартные `text-sm`, `rounded-lg` и `shadow-md` тоже запрещены, используются только `text-display/title/body/caption`, `rounded-control/card/full` и `shadow-card`.
3. Не задавать цвет и размер через `style={{…}}`.
4. Не добавлять новые токены и не менять их значения без такой же правки в UI-kit Figma и строки в этой таблице.
5. Интерактивный элемент — только `button` или `a` (`Link`). Не делать `div` с `onClick`.
6. Тени только `shadow-card`, радиусы только `rounded-control` для полей и кнопок и `rounded-card` для карточек.
7. Не менять классы стиля в экранах, собранных агентом, без правки этого файла или токенов в том же коммите.
