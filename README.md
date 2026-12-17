# Копилка

Личный трекер доходов и расходов: вручную записываешь покупки и поступления и сразу видишь итог месяца и расходы по категориям. Продукт — [PRODUCT.md](PRODUCT.md), правила для агента — [CLAUDE.md](CLAUDE.md), журнал решений — [DECISIONS.md](DECISIONS.md), дизайн — [DESIGN.md](DESIGN.md).

Прод: https://idontknownothing.vercel.app

## Экраны и состояния «Копилки»

Данные живые: Supabase (Postgres + Auth), схема — [supabase/migrations](supabase/migrations), описание — [docs/schema.md](docs/schema.md), проверка доступа — [docs/security.md](docs/security.md). Без входа любой адрес, кроме `/login` и `/api/health`, ведёт на `/login`. Состояния показываются по настоящему ответу базы, параметра `?state=` больше нет. Скриншоты в [docs/screens/](docs/screens/) сняты на моковых данных КТ-2.

| Экран | Состояние | Когда | Что видит пользователь |
| --- | --- | --- | --- |
| Вход | форма / ошибка | `/login` | email и пароль; неверный ввод подсвечивается до запроса, ошибка Supabase — текстом над формой |
| Операции (главный) | успех | `/` | итог месяца, список своих операций, переключатель месяцев |
| Операции (главный) | загрузка | пока идёт запрос | заглушки строк (`app/loading.tsx`) |
| Операции (главный) | пусто | в месяце нет операций | «За <месяц> операций пока нет» и кнопка «Добавить операцию» |
| Операции (главный) | ошибка | база недоступна | понятный текст ошибки и «Повторить» |
| Новая / изменить операцию | ошибка | форма или база отклонили ввод | подсказка под полем; ошибка базы (например, дата в будущем) — над формой, данные на месте |
| Новая / изменить / удалить | успех | после сохранения | возврат к списку с сообщением «Операция добавлена / изменена / удалена» |
| Сводка | успех / пусто / ошибка | `/summary` | итог и расходы по категориям из базы |
| Админка | только admin | `/admin` | email, роль и число операций каждого пользователя, без сумм; обычному пользователю — «Раздел только для администратора» |
| Подсказка категории (LLM) | ожидание / ошибка / таймаут | `/operations/new?llm=loading`, `?llm=error`, `?llm=timeout` | «Подбираем…» и неактивная кнопка; «Сервис подсказок сейчас недоступен…»; «Подсказка не пришла за 8 секунд…» — без обращения к модели |

Для запуска с базой скопируйте `.env.example` в `.env.local` и заполните адрес и publishable key проекта Supabase.

Дизайн-система: UI-kit в Figma и правила лежат в [DESIGN.md](DESIGN.md), токены — в `app/globals.css`.

## Установка и запуск

Нужны git и **Node 24** (версия в `.nvmrc`; проверить — `node -v` показывает `v24.x.x`, иначе `nvm install && nvm use`).

### 1. Код и зависимости

```bash
git clone https://github.com/agapovajane-arch/idontknownothing.git
cd idontknownothing
npm ci
npx playwright install chromium
```

### 2. База в Supabase

1. Создать проект на https://supabase.com (бесплатный тариф подходит). Пароль базы сохранить — он понадобится один раз.
2. Применить миграции из `supabase/migrations` — таблицы, RLS, роли и справочник категорий:
   ```bash
   npx supabase login
   npx supabase link --project-ref <ref проекта>
   npx supabase db push --remote
   ```
   Флаг `--remote` обязателен: Supabase CLI 3.x без него применяет миграции к локальной базе в Docker и падает с `ECONNREFUSED 127.0.0.1:54322`. Если `db push --remote` висит на «Initialising login role...» дольше минуты — сеть блокирует прямой порт базы; тогда через пулер на 6543:
   ```bash
   npx supabase db push --db-url 'postgresql://postgres.<ref>:<пароль>@<host пулера>:6543/postgres'
   ```
   Строку пулера брать в проекте: кнопка **Connect** → вкладка **Direct** → Method **Transaction pooler**, вместо `[YOUR-PASSWORD]` вписать пароль базы. Кавычки — одинарные: в двойных zsh ломается на `!` в пароле (`event not found`). Проверено на чистой базе 17 декабря 2026 — docs/fresh-start.md.
3. Authentication → Sign In / Providers → Email: **Enable Email provider** включён, **Confirm email** выключен (иначе встроенная почта Supabase упирается в лимит писем).
4. Завести тестовых пользователей: Authentication → Users → Add user → Create new user, галочка **Auto Confirm User**. Нужны три: A и B (обычные), третий — администратор.
5. Назначить администратора в SQL Editor:
   ```sql
   update public.profiles set role = 'admin' where email = '<email администратора>';
   ```
   Через приложение и API роль поменять нельзя — так и задумано (docs/security.md).

### 3. Переменные окружения

Скопировать `.env.example` в `.env.local` (он в `.gitignore`) и вписать значения своего проекта: Project Settings → API Keys.

| Переменная | Кто читает | Что это |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | приложение (`lib/supabase/config.ts`) | адрес проекта Supabase, попадает в браузер |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | приложение (`lib/supabase/config.ts`) | publishable key `sb_publishable_…`, попадает в браузер |
| `TEST_USER_A_EMAIL`, `TEST_USER_A_PASSWORD` | e2e-тесты, `scripts/security-check.mjs` | тестовый пользователь A (роль user) |
| `TEST_USER_B_EMAIL`, `TEST_USER_B_PASSWORD` | `scripts/security-check.mjs` | тестовый пользователь B (роль user) |
| `TEST_USER_ADMIN_EMAIL`, `TEST_USER_ADMIN_PASSWORD` | `scripts/security-check.mjs` | тестовый администратор |
| `OPENROUTER_API_KEY` | сервер (`app/operations/suggest.ts`), `npm run eval:llm` | ключ OpenRouter для подсказки категории, **секрет**, только на сервере |
| `OPENROUTER_MODEL` | там же | идентификатор модели, например `deepseek/deepseek-v4.1-flash-1017` |

Значений в репозитории нет. Secret key (`sb_secret_…`) приложению не нужен и не должен попадать ни в код, ни в переменные с `NEXT_PUBLIC_`. Тестовые переменные необязательны: если их нет, `security-check.mjs` спросит email и пароли при запуске. В Vercel (Settings → Environment Variables, Production и Preview) нужны две `NEXT_PUBLIC_…` и две `OPENROUTER_…` (без них приложение работает, но кнопка «Подсказать категорию» пишет, что сервис подсказок недоступен); в GitHub Actions (Settings → Secrets) — обе `NEXT_PUBLIC_…` и `TEST_USER_A_…` для e2e.

### 4. Запуск

```bash
npm run dev
```

Откройте http://localhost:3000 — без входа откроется `/login`. Проверить, что переменные подошли: http://localhost:3000/api/health должен ответить `"supabase":"ok"`; иначе там написано, что не так (переменная не задана, адрес не похож на API Supabase, ключ не подошёл), — значения при этом не показываются. Ошибки базы пишутся в лог сервера с меткой `[kopilka]`. Сборка как на проде: `npm run build`, затем `npm run start`.

## Тесты и проверки

```bash
npm run typecheck   # TypeScript
npm test            # Vitest: tests/unit
npm run build       # сборка
npm run test:e2e    # Playwright: tests/e2e, нужен TEST_USER_A_* в .env.local
node scripts/security-check.mjs > docs/security-check-output.md   # запросы в обход интерфейса
gitleaks git --redact .   # секреты в истории (brew install gitleaks)
```

E2E поднимает свой сервер на порту 3100 и проходит ключевой сценарий из [docs/acceptance.md](docs/acceptance.md) под тестовым аккаунтом в живой базе: каждый прогон работает в случайном месяце 2001–2020 и в конце удаляет созданное. CI (`.github/workflows/ci.yml`) запускает typecheck, unit, build и e2e на каждый push и pull request.

После `npm run build` git может показать изменённый `next-env.d.ts` — это служебный файл Next.js: `git checkout next-env.d.ts`.

## Карта
- `app/` — экраны: `page.tsx` (операции за месяц), `operations/new`, `operations/[id]/edit`, `summary`, `admin`, `login`; `operations/actions.ts` и `login/actions.ts` — server actions; `api/health` — проверочный маршрут.
- `components/` — форма операции, строка списка, итог месяца, шапка; `components/ui/button.tsx` — shadcn/ui на Radix.
- `lib/` — `money.ts` (копейки и форматирование), `operation-input.ts` (проверка формы), `operations.ts` (запросы к базе), `db-errors.ts` (ошибки на языке интерфейса), `supabase/` (клиент), `auth.ts`.
- `proxy.ts` — без сессии пускает только на `/login` и `/api/health`.
- `supabase/migrations/` — схема, RLS, триггеры; описание — `docs/schema.md`.
- `docs/` — acceptance criteria, журнал бага, безопасность, скриншоты отката и мониторинга, `fresh-start.md` (запуск с нуля на новой базе); `docs/specs/` — спецификации и планы экранов; `scripts/security-check.mjs` — проверка доступа.
- `tests/unit`, `tests/e2e`, `.github/workflows/ci.yml` — проверки.

## Путь по курсу
Пара 1: запуск и PRODUCT. Пара 2: свои правила, спецификация/план/фича/коммит, git revert и решения. Пары 3–4: экраны и свой UI-kit. Пары 5–6: схема, CRUD, роли, RLS, аудит. Пары 7–8: сценарные тесты, PR, деплой/откат/мониторинг. Пары 9–10: LLM/evals и передача.

Не коммитить реальные .env, ключи и тестовые пароли. .env.example содержит только имена. Публикация репозитория на GitHub не заменяет деплой на Vercel. Баллы и сроки — по выданному силлабусу.
