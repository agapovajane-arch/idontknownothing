# Схема данных «Копилки»

Источник правды — миграции в [supabase/migrations](../supabase/migrations/). Все таблицы и колонки, к которым обращается код, создаёт миграция `20261208182459_init_schema.sql`. Применяется командой `npx supabase db push`.

## Таблицы

| Таблица | Что хранит |
| --- | --- |
| `profiles` | Профиль пользователя: email и роль (`user` или `admin`), одна строка на каждого пользователя Supabase Auth. |
| `categories` | Справочник категорий операций (Продукты, Зарплата…) с типом: расход или доход. |
| `operations` | Основная сущность: доходы и расходы пользователя — сумма в копейках, тип, категория, дата, комментарий. |

### profiles
| Поле | Тип | Ограничения |
| --- | --- | --- |
| id | uuid | PK, FK → `auth.users(id)` on delete cascade |
| email | text | not null |
| role | `app_role` enum (`user`, `admin`) | not null, default `user` |
| created_at | timestamptz | not null, default now() |

### categories
| Поле | Тип | Ограничения |
| --- | --- | --- |
| id | uuid | PK, default gen_random_uuid() |
| name | text | not null, 1–40 символов |
| kind | `operation_type` enum (`income`, `expense`) | not null |
| created_at | timestamptz | not null, default now() |

Уникальность: `(name, kind)`. Девять категорий добавляет та же миграция.

### operations (основная сущность)
| Поле | Тип | Ограничения |
| --- | --- | --- |
| id | uuid | PK, default gen_random_uuid() |
| owner_id | uuid | not null, default auth.uid(), FK → `profiles(id)` on delete cascade |
| amount_kopecks | bigint | not null, check: больше 0 и не больше 100 000 000 000 (1 млрд ₽) |
| type | `operation_type` enum | not null |
| category_id | uuid | not null, FK → `categories(id)` on delete restrict |
| date | date | not null, не позже завтрашнего дня и не раньше 2000-01-01 (триггер) |
| comment | text | до 200 символов (check), пустая строка превращается в null |
| created_at | timestamptz | not null, default now() |
| updated_at | timestamptz | not null, обновляется триггером |

Индексы: `(owner_id, date desc)` — список за месяц; `(category_id)`.

## Связи
- `auth.users` 1 — 1 `profiles`: профиль создаёт триггер `on_auth_user_created`.
- `profiles` 1 — N `operations`: через `operations.owner_id`.
- `categories` 1 — N `operations`: через `operations.category_id`. Категорию, у которой есть операции, удалить нельзя (`restrict`).

## Серверная проверка
Триггер `operations_check` (before insert or update) срабатывает на любой запрос: из интерфейса, из server action и прямым запросом к REST API Supabase.
- `owner_id` всегда равен `auth.uid()` пишущего, сменить владельца при update нельзя.
- Тип категории должен совпадать с типом операции (`kopilka:category_type_mismatch`).
- Дата не в будущем и не раньше 2000 года (`kopilka:date_in_future`, `kopilka:date_too_old`).

Ограничения `check` на сумму и комментарий отклоняют запрос с кодом `23514`. Тексты ошибок для пользователя лежат в `lib/db-errors.ts`.

## Функции
| Функция | Зачем |
| --- | --- |
| `handle_new_user()` | security definer: создаёт строку profiles с ролью `user` при регистрации. |
| `is_admin()` | security definer: роль текущего пользователя для политик. Без неё политика на profiles читала бы саму себя и ушла бы в рекурсию. |
| `check_operation()` | Серверная проверка операции, см. выше. |
| `admin_user_stats()` | security definer: для админки — email, роль и число операций каждого пользователя, без сумм. Любому, кроме администратора, отвечает `42501`. |

## Права и RLS
RLS включён на всех трёх таблицах. Роли `anon` не выдано никаких прав. Матрица доступа и проверки в обход интерфейса описаны в [docs/security.md](security.md).
