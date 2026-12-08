# Результаты scripts/security-check.mjs

Запуск: 2026-12-08 19:05 UTC. Тестовые пользователи A и B — роль user, ADMIN — роль admin. Токены, ключ, адрес проекта, email и id заменены метками.

## 1. Без входа (роль anon)

### Чтение операций без токена

Ожидание: отказ: у anon нет прав на таблицу

```bash
curl -X GET 'https://<PROJECT>.supabase.co/rest/v1/operations?select=*' \
  -H 'apikey: <PUBLISHABLE_KEY>'
```

Ответ: **401**

```json
{
  "code": "42501",
  "details": null,
  "hint": "Grant the required privileges to the current role with: GRANT SELECT ON public.operations TO anon;",
  "message": "permission denied for table operations"
}
```

### Чтение профилей без токена

Ожидание: отказ

```bash
curl -X GET 'https://<PROJECT>.supabase.co/rest/v1/profiles?select=*' \
  -H 'apikey: <PUBLISHABLE_KEY>'
```

Ответ: **401**

```json
{
  "code": "42501",
  "details": null,
  "hint": "Grant the required privileges to the current role with: GRANT SELECT ON public.profiles TO anon;",
  "message": "permission denied for table profiles"
}
```

### Админ-функция без токена

Ожидание: отказ

```bash
curl -X POST 'https://<PROJECT>.supabase.co/rest/v1/rpc/admin_user_stats' \
  -H 'apikey: <PUBLISHABLE_KEY>' \
  -H 'Content-Type: application/json' -d '{}'
```

Ответ: **401**

```json
{
  "code": "42501",
  "details": null,
  "hint": null,
  "message": "permission denied for function admin_user_stats"
}
```

## 2. Пользователь A читает данные пользователя B

### A читает операции B по owner_id

Ожидание: 200 и пустой массив — RLS отсекает чужие строки

```bash
curl -X GET 'https://<PROJECT>.supabase.co/rest/v1/operations?select=id,amount_kopecks,owner_id&owner_id=eq.<ID_B>' \
  -H 'apikey: <PUBLISHABLE_KEY>' \
  -H 'Authorization: Bearer <TOKEN_A>'
```

Ответ: **200**

```json
[]
```

### A читает операцию B по id

Ожидание: 200 и []

```bash
curl -X GET 'https://<PROJECT>.supabase.co/rest/v1/operations?select=*&id=eq.<OP_B>' \
  -H 'apikey: <PUBLISHABLE_KEY>' \
  -H 'Authorization: Bearer <TOKEN_A>'
```

Ответ: **200**

```json
[]
```

### A читает все профили

Ожидание: 200 и только своя строка

```bash
curl -X GET 'https://<PROJECT>.supabase.co/rest/v1/profiles?select=id,email,role' \
  -H 'apikey: <PUBLISHABLE_KEY>' \
  -H 'Authorization: Bearer <TOKEN_A>'
```

Ответ: **200**

```json
[
  {
    "id": "<ID_A>",
    "email": "<EMAIL_A>",
    "role": "user"
  }
]
```

## 3. Изменение и удаление чужой записи

### A меняет сумму операции B

Ожидание: 200 и [] — ни одна строка не изменена

```bash
curl -X PATCH 'https://<PROJECT>.supabase.co/rest/v1/operations?id=eq.<OP_B>' \
  -H 'apikey: <PUBLISHABLE_KEY>' \
  -H 'Authorization: Bearer <TOKEN_A>' \
  -H 'Content-Type: application/json' -d '{"amount_kopecks":1}' \
  -H 'Prefer: return=representation'
```

Ответ: **200**

```json
[]
```

### A удаляет операцию B

Ожидание: 200 и [] — ни одна строка не удалена

```bash
curl -X DELETE 'https://<PROJECT>.supabase.co/rest/v1/operations?id=eq.<OP_B>' \
  -H 'apikey: <PUBLISHABLE_KEY>' \
  -H 'Authorization: Bearer <TOKEN_A>' \
  -H 'Prefer: return=representation'
```

Ответ: **200**

```json
[]
```

### B проверяет свою операцию после попыток A

Ожидание: сумма 12345, строка на месте

```bash
curl -X GET 'https://<PROJECT>.supabase.co/rest/v1/operations?select=id,amount_kopecks&id=eq.<OP_B>' \
  -H 'apikey: <PUBLISHABLE_KEY>' \
  -H 'Authorization: Bearer <TOKEN_B>'
```

Ответ: **200**

```json
[
  {
    "id": "<OP_B>",
    "amount_kopecks": 12345
  }
]
```

### A создаёт операцию с owner_id пользователя B

Ожидание: строка создаётся, но владелец — A: триггер подставляет auth.uid()

```bash
curl -X POST 'https://<PROJECT>.supabase.co/rest/v1/operations?select=id,owner_id' \
  -H 'apikey: <PUBLISHABLE_KEY>' \
  -H 'Authorization: Bearer <TOKEN_A>' \
  -H 'Content-Type: application/json' -d '{"owner_id":"<ID_B>","amount_kopecks":100,"type":"expense","category_id":"<CATEGORY_EXPENSE>","date":"2026-12-08","comment":"security-check A"}' \
  -H 'Prefer: return=representation'
```

Ответ: **201**

```json
[
  {
    "id": "<UUID>",
    "owner_id": "<ID_A>"
  }
]
```

## 4. Повышение роли

### A ставит себе role=admin

Ожидание: отказ 42501: у authenticated нет права update на profiles

```bash
curl -X PATCH 'https://<PROJECT>.supabase.co/rest/v1/profiles?id=eq.<ID_A>' \
  -H 'apikey: <PUBLISHABLE_KEY>' \
  -H 'Authorization: Bearer <TOKEN_A>' \
  -H 'Content-Type: application/json' -d '{"role":"admin"}' \
  -H 'Prefer: return=representation'
```

Ответ: **403**

```json
{
  "code": "42501",
  "details": null,
  "hint": "Grant the required privileges to the current role with: GRANT UPDATE ON public.profiles TO authenticated;",
  "message": "permission denied for table profiles"
}
```

### A вызывает админ-функцию

Ожидание: отказ 42501 kopilka:admin_only

```bash
curl -X POST 'https://<PROJECT>.supabase.co/rest/v1/rpc/admin_user_stats' \
  -H 'apikey: <PUBLISHABLE_KEY>' \
  -H 'Authorization: Bearer <TOKEN_A>' \
  -H 'Content-Type: application/json' -d '{}'
```

Ответ: **403**

```json
{
  "code": "42501",
  "details": null,
  "hint": null,
  "message": "kopilka:admin_only"
}
```

### A добавляет категорию

Ожидание: отказ: писать в справочник может только админ (RLS)

```bash
curl -X POST 'https://<PROJECT>.supabase.co/rest/v1/categories' \
  -H 'apikey: <PUBLISHABLE_KEY>' \
  -H 'Authorization: Bearer <TOKEN_A>' \
  -H 'Content-Type: application/json' -d '{"name":"Взлом","kind":"expense"}' \
  -H 'Prefer: return=representation'
```

Ответ: **403**

```json
{
  "code": "42501",
  "details": null,
  "hint": null,
  "message": "new row violates row-level security policy for table \"categories\""
}
```

## 5. Обход проверки формы прямым запросом

### Отрицательная сумма

Ожидание: отказ 23514 (check amount_kopecks > 0)

```bash
curl -X POST 'https://<PROJECT>.supabase.co/rest/v1/operations' \
  -H 'apikey: <PUBLISHABLE_KEY>' \
  -H 'Authorization: Bearer <TOKEN_A>' \
  -H 'Content-Type: application/json' -d '{"amount_kopecks":-500,"type":"expense","category_id":"<CATEGORY_EXPENSE>","date":"2026-12-08"}' \
  -H 'Prefer: return=representation'
```

Ответ: **400**

```json
{
  "code": "23514",
  "details": null,
  "hint": null,
  "message": "new row for relation \"operations\" violates check constraint \"operations_amount_kopecks_check\""
}
```

### Расход в категории дохода

Ожидание: отказ P0001 kopilka:category_type_mismatch

```bash
curl -X POST 'https://<PROJECT>.supabase.co/rest/v1/operations' \
  -H 'apikey: <PUBLISHABLE_KEY>' \
  -H 'Authorization: Bearer <TOKEN_A>' \
  -H 'Content-Type: application/json' -d '{"amount_kopecks":500,"type":"expense","category_id":"<CATEGORY_INCOME>","date":"2026-12-08"}' \
  -H 'Prefer: return=representation'
```

Ответ: **400**

```json
{
  "code": "P0001",
  "details": null,
  "hint": null,
  "message": "kopilka:category_type_mismatch"
}
```

### Дата в будущем

Ожидание: отказ P0001 kopilka:date_in_future

```bash
curl -X POST 'https://<PROJECT>.supabase.co/rest/v1/operations' \
  -H 'apikey: <PUBLISHABLE_KEY>' \
  -H 'Authorization: Bearer <TOKEN_A>' \
  -H 'Content-Type: application/json' -d '{"amount_kopecks":500,"type":"expense","category_id":"<CATEGORY_EXPENSE>","date":"2099-01-01"}' \
  -H 'Prefer: return=representation'
```

Ответ: **400**

```json
{
  "code": "P0001",
  "details": null,
  "hint": null,
  "message": "kopilka:date_in_future"
}
```

### Комментарий длиннее 200 символов

Ожидание: отказ 23514

```bash
curl -X POST 'https://<PROJECT>.supabase.co/rest/v1/operations' \
  -H 'apikey: <PUBLISHABLE_KEY>' \
  -H 'Authorization: Bearer <TOKEN_A>' \
  -H 'Content-Type: application/json' -d '{"amount_kopecks":500,"type":"expense","category_id":"<CATEGORY_EXPENSE>","date":"2026-12-08","comment":"xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"}' \
  -H 'Prefer: return=representation'
```

Ответ: **400**

```json
{
  "code": "23514",
  "details": null,
  "hint": null,
  "message": "new row for relation \"operations\" violates check constraint \"operations_comment_check\""
}
```

### PATCH своей операции в отрицательную сумму

Ожидание: отказ 23514 — проверка срабатывает и на update

```bash
curl -X PATCH 'https://<PROJECT>.supabase.co/rest/v1/operations?comment=eq.security-check%20A' \
  -H 'apikey: <PUBLISHABLE_KEY>' \
  -H 'Authorization: Bearer <TOKEN_A>' \
  -H 'Content-Type: application/json' -d '{"amount_kopecks":-1}' \
  -H 'Prefer: return=representation'
```

Ответ: **400**

```json
{
  "code": "23514",
  "details": null,
  "hint": null,
  "message": "new row for relation \"operations\" violates check constraint \"operations_amount_kopecks_check\""
}
```

## 6. Администратор

### Админ читает операции B

Ожидание: 200 и [] — чужие операции не видны даже админу

```bash
curl -X GET 'https://<PROJECT>.supabase.co/rest/v1/operations?select=*&owner_id=eq.<ID_B>' \
  -H 'apikey: <PUBLISHABLE_KEY>' \
  -H 'Authorization: Bearer <TOKEN_ADMIN>'
```

Ответ: **200**

```json
[]
```

### Админ меняет сумму операции B

Ожидание: 200 и [] — ни одна строка не изменена

```bash
curl -X PATCH 'https://<PROJECT>.supabase.co/rest/v1/operations?id=eq.<OP_B>' \
  -H 'apikey: <PUBLISHABLE_KEY>' \
  -H 'Authorization: Bearer <TOKEN_ADMIN>' \
  -H 'Content-Type: application/json' -d '{"amount_kopecks":1}' \
  -H 'Prefer: return=representation'
```

Ответ: **200**

```json
[]
```

### Админ вызывает админ-функцию

Ожидание: 200: email, роль и число операций — без сумм и комментариев

```bash
curl -X POST 'https://<PROJECT>.supabase.co/rest/v1/rpc/admin_user_stats' \
  -H 'apikey: <PUBLISHABLE_KEY>' \
  -H 'Authorization: Bearer <TOKEN_ADMIN>' \
  -H 'Content-Type: application/json' -d '{}'
```

Ответ: **200**

```json
[
  {
    "email": "<EMAIL_OTHER>",
    "role": "user",
    "operations_count": 0,
    "created_at": "2026-12-08T18:59:46.519208+00:00"
  },
  {
    "email": "<EMAIL_ADMIN>",
    "role": "admin",
    "operations_count": 0,
    "created_at": "2026-12-08T19:00:08.208076+00:00"
  },
  {
    "email": "<EMAIL_B>",
    "role": "user",
    "operations_count": 1,
    "created_at": "2026-12-08T19:00:23.152388+00:00"
  },
  {
    "email": "<EMAIL_A>",
    "role": "user",
    "operations_count": 1,
    "created_at": "2026-12-08T19:02:56.664201+00:00"
  }
]
```

### Админ меняет роль через API

Ожидание: отказ 42501: менять роли можно только в SQL Editor

```bash
curl -X PATCH 'https://<PROJECT>.supabase.co/rest/v1/profiles?id=eq.<ID_B>' \
  -H 'apikey: <PUBLISHABLE_KEY>' \
  -H 'Authorization: Bearer <TOKEN_ADMIN>' \
  -H 'Content-Type: application/json' -d '{"role":"admin"}' \
  -H 'Prefer: return=representation'
```

Ответ: **403**

```json
{
  "code": "42501",
  "details": null,
  "hint": "Grant the required privileges to the current role with: GRANT UPDATE ON public.profiles TO authenticated;",
  "message": "permission denied for table profiles"
}
```

Тестовые операции удалены в конце прогона.

