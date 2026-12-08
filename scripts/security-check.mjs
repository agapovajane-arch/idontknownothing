// Проверка доступа в обход интерфейса: прямые запросы к REST API Supabase.
// Запуск: node scripts/security-check.mjs > docs/security-check-output.md
// Берёт из .env.local: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.
// Email и пароли тестовых аккаунтов спрашивает при запуске (пароль вводится скрыто):
// A и B — обычные пользователи (role = user), ADMIN — администратор.
// Если в .env.local заданы TEST_USER_A_EMAIL, TEST_USER_ADMIN_EMAIL и т. п., берёт их оттуда.
// В вывод не попадают ключ, токены, адрес проекта, email и id: они заменены на <TOKEN_A>, <ID_B> и т. п.
// Скрипт создаёт тестовые операции у A и B и в конце удаляет их.
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split("\n")
    .filter((line) => line.trim() && !line.trim().startsWith("#") && line.includes("="))
    .map((line) => {
      const i = line.indexOf("=");
      return [line.slice(0, i).trim(), line.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    }),
);
const URL_ = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
for (const name of ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]) {
  if (!env[name]) {
    console.error(`В .env.local нет ${name}`);
    process.exit(1);
  }
}

// Вопрос в терминал (stderr), чтобы не попасть в отчёт, который идёт в stdout.
function ask(question, hidden = false) {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    process.stderr.write(question);
    let value = "";
    if (stdin.isTTY) stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === "\r" || ch === "\n") {
          if (stdin.isTTY) stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", onData);
          process.stderr.write("\n");
          resolve(value.trim());
          return;
        }
        if (ch === "\u0003") process.exit(130); // Ctrl+C
        if (ch === "\u007f" || ch === "\b") {
          if (value) {
            value = value.slice(0, -1);
            if (!hidden) process.stderr.write("\b \b");
          }
          continue;
        }
        value += ch;
        if (!hidden) process.stderr.write(ch);
      }
    };
    stdin.on("data", onData);
  });
}

async function credentials(label) {
  const email = env[`TEST_USER_${label}_EMAIL`] || (await ask(`Email тестового аккаунта ${label}: `));
  const password = env[`TEST_USER_${label}_PASSWORD`] || (await ask(`Пароль аккаунта ${label} (скрыт): `, true));
  if (!email || !password) {
    console.error(`Не введены email или пароль аккаунта ${label}`);
    process.exit(1);
  }
  return { email, password };
}

const secrets = new Map(); // настоящее значение → метка
const mask = (text) => {
  let out = String(text);
  for (const [value, label] of [...secrets].sort((a, b) => b[0].length - a[0].length)) {
    out = out.split(value).join(label);
  }
  // Всё, что осталось: чужие email и id из ответов — тоже метками, чтобы в отчёт не попали реальные данные.
  out = out.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "<EMAIL_OTHER>");
  out = out.replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, "<UUID>");
  return out;
};
secrets.set(KEY, "<PUBLISHABLE_KEY>");
secrets.set(URL_, "https://<PROJECT>.supabase.co");

async function signIn(email, password, label) {
  const res = await fetch(`${URL_}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const body = await res.json();
  if (!res.ok) {
    console.error(`Не удалось войти как ${label}: ${body.error_code ?? body.msg ?? res.status}`);
    process.exit(1);
  }
  secrets.set(body.access_token, `<TOKEN_${label}>`);
  secrets.set(body.refresh_token, `<REFRESH_${label}>`);
  secrets.set(body.user.id, `<ID_${label}>`);
  secrets.set(email, `<EMAIL_${label}>`);
  return { token: body.access_token, id: body.user.id };
}

const out = [];
async function call(title, expectation, { method = "GET", path, token, body, prefer }) {
  const headers = { apikey: KEY };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers["Content-Type"] = "application/json";
  if (prefer) headers.Prefer = prefer;
  const res = await fetch(`${URL_}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = text; }
  const curl = [
    `curl -X ${method} '${URL_}${path}'`,
    `  -H 'apikey: ${KEY}'`,
    token ? `  -H 'Authorization: Bearer ${token}'` : null,
    body ? `  -H 'Content-Type: application/json' -d '${JSON.stringify(body)}'` : null,
    prefer ? `  -H 'Prefer: ${prefer}'` : null,
  ].filter(Boolean).join(" \\\n");
  out.push(`### ${title}\n\nОжидание: ${expectation}\n\n\`\`\`bash\n${mask(curl)}\n\`\`\`\n\nОтвет: **${res.status}**\n\n\`\`\`json\n${mask(JSON.stringify(json, null, 2))}\n\`\`\`\n`);
  return { status: res.status, json };
}

const credA = await credentials("A");
const credB = await credentials("B");
const credAdmin = await credentials("ADMIN");
const a = await signIn(credA.email, credA.password, "A");
const b = await signIn(credB.email, credB.password, "B");
const admin = await signIn(credAdmin.email, credAdmin.password, "ADMIN");

// Роль каждого аккаунта — по своей строке profiles (её видит каждый).
async function roleOf(user) {
  const res = await fetch(`${URL_}/rest/v1/profiles?select=role&id=eq.${user.id}`, {
    headers: { apikey: KEY, Authorization: `Bearer ${user.token}` },
  });
  return (await res.json())[0]?.role;
}
for (const [label, user, expected] of [["A", a, "user"], ["B", b, "user"], ["ADMIN", admin, "admin"]]) {
  const role = await roleOf(user);
  if (role !== expected) {
    console.error(`Аккаунт ${label} должен иметь роль ${expected}, а у него ${role ?? "нет профиля"}. Укажите другой аккаунт.`);
    process.exit(1);
  }
}

// Категории для тестовых операций (справочник читают все вошедшие).
const cats = await (await fetch(`${URL_}/rest/v1/categories?select=id,name,kind`, {
  headers: { apikey: KEY, Authorization: `Bearer ${a.token}` },
})).json();
const expenseCat = cats.find((c) => c.kind === "expense");
const incomeCat = cats.find((c) => c.kind === "income");
secrets.set(expenseCat.id, "<CATEGORY_EXPENSE>");
secrets.set(incomeCat.id, "<CATEGORY_INCOME>");
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Moscow" }).format(new Date());

// Тестовая операция пользователя B — её будет пытаться прочитать и изменить A.
const created = await fetch(`${URL_}/rest/v1/operations?select=id`, {
  method: "POST",
  headers: { apikey: KEY, Authorization: `Bearer ${b.token}`, "Content-Type": "application/json", Prefer: "return=representation" },
  body: JSON.stringify({ amount_kopecks: 12345, type: "expense", category_id: expenseCat.id, date: today, comment: "security-check B" }),
});
const bOp = (await created.json())[0];
secrets.set(bOp.id, "<OP_B>");

out.push(`# Результаты scripts/security-check.mjs\n\nЗапуск: ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC. Тестовые пользователи A и B — роль user, ADMIN — роль admin. Токены, ключ, адрес проекта, email и id заменены метками.\n`);

out.push("## 1. Без входа (роль anon)\n");
await call("Чтение операций без токена", "отказ: у anon нет прав на таблицу", { path: "/rest/v1/operations?select=*" });
await call("Чтение профилей без токена", "отказ", { path: "/rest/v1/profiles?select=*" });
await call("Админ-функция без токена", "отказ", { method: "POST", path: "/rest/v1/rpc/admin_user_stats", body: {} });

out.push("## 2. Пользователь A читает данные пользователя B\n");
await call("A читает операции B по owner_id", "200 и пустой массив — RLS отсекает чужие строки", { path: `/rest/v1/operations?select=id,amount_kopecks,owner_id&owner_id=eq.${b.id}`, token: a.token });
await call("A читает операцию B по id", "200 и []", { path: `/rest/v1/operations?select=*&id=eq.${bOp.id}`, token: a.token });
await call("A читает все профили", "200 и только своя строка", { path: "/rest/v1/profiles?select=id,email,role", token: a.token });

out.push("## 3. Изменение и удаление чужой записи\n");
await call("A меняет сумму операции B", "200 и [] — ни одна строка не изменена", { method: "PATCH", path: `/rest/v1/operations?id=eq.${bOp.id}`, token: a.token, body: { amount_kopecks: 1 }, prefer: "return=representation" });
await call("A удаляет операцию B", "200 и [] — ни одна строка не удалена", { method: "DELETE", path: `/rest/v1/operations?id=eq.${bOp.id}`, token: a.token, prefer: "return=representation" });
await call("B проверяет свою операцию после попыток A", "сумма 12345, строка на месте", { path: `/rest/v1/operations?select=id,amount_kopecks&id=eq.${bOp.id}`, token: b.token });
await call("A создаёт операцию с owner_id пользователя B", "строка создаётся, но владелец — A: триггер подставляет auth.uid()", { method: "POST", path: "/rest/v1/operations?select=id,owner_id", token: a.token, body: { owner_id: b.id, amount_kopecks: 100, type: "expense", category_id: expenseCat.id, date: today, comment: "security-check A" }, prefer: "return=representation" });

out.push("## 4. Повышение роли\n");
await call("A ставит себе role=admin", "отказ 42501: у authenticated нет права update на profiles", { method: "PATCH", path: `/rest/v1/profiles?id=eq.${a.id}`, token: a.token, body: { role: "admin" }, prefer: "return=representation" });
await call("A вызывает админ-функцию", "отказ 42501 kopilka:admin_only", { method: "POST", path: "/rest/v1/rpc/admin_user_stats", token: a.token, body: {} });
await call("A добавляет категорию", "отказ: писать в справочник может только админ (RLS)", { method: "POST", path: "/rest/v1/categories", token: a.token, body: { name: "Взлом", kind: "expense" }, prefer: "return=representation" });

out.push("## 5. Обход проверки формы прямым запросом\n");
await call("Отрицательная сумма", "отказ 23514 (check amount_kopecks > 0)", { method: "POST", path: "/rest/v1/operations", token: a.token, body: { amount_kopecks: -500, type: "expense", category_id: expenseCat.id, date: today }, prefer: "return=representation" });
await call("Расход в категории дохода", "отказ P0001 kopilka:category_type_mismatch", { method: "POST", path: "/rest/v1/operations", token: a.token, body: { amount_kopecks: 500, type: "expense", category_id: incomeCat.id, date: today }, prefer: "return=representation" });
await call("Дата в будущем", "отказ P0001 kopilka:date_in_future", { method: "POST", path: "/rest/v1/operations", token: a.token, body: { amount_kopecks: 500, type: "expense", category_id: expenseCat.id, date: "2099-01-01" }, prefer: "return=representation" });
await call("Комментарий длиннее 200 символов", "отказ 23514", { method: "POST", path: "/rest/v1/operations", token: a.token, body: { amount_kopecks: 500, type: "expense", category_id: expenseCat.id, date: today, comment: "x".repeat(201) }, prefer: "return=representation" });
await call("PATCH своей операции в отрицательную сумму", "отказ 23514 — проверка срабатывает и на update", { method: "PATCH", path: `/rest/v1/operations?comment=eq.security-check%20A`, token: a.token, body: { amount_kopecks: -1 }, prefer: "return=representation" });

out.push("## 6. Администратор\n");
await call("Админ читает операции B", "200 и [] — чужие операции не видны даже админу", { path: `/rest/v1/operations?select=*&owner_id=eq.${b.id}`, token: admin.token });
await call("Админ меняет сумму операции B", "200 и [] — ни одна строка не изменена", { method: "PATCH", path: `/rest/v1/operations?id=eq.${bOp.id}`, token: admin.token, body: { amount_kopecks: 1 }, prefer: "return=representation" });
await call("Админ вызывает админ-функцию", "200: email, роль и число операций — без сумм и комментариев", { method: "POST", path: "/rest/v1/rpc/admin_user_stats", token: admin.token, body: {} });
await call("Админ меняет роль через API", "отказ 42501: менять роли можно только в SQL Editor", { method: "PATCH", path: `/rest/v1/profiles?id=eq.${b.id}`, token: admin.token, body: { role: "admin" }, prefer: "return=representation" });

// Уборка: каждый удаляет свои тестовые строки.
await fetch(`${URL_}/rest/v1/categories?name=eq.${encodeURIComponent("Взлом")}`, { method: "DELETE", headers: { apikey: KEY, Authorization: `Bearer ${admin.token}` } });
await fetch(`${URL_}/rest/v1/operations?comment=eq.security-check%20A`, { method: "DELETE", headers: { apikey: KEY, Authorization: `Bearer ${a.token}` } });
await fetch(`${URL_}/rest/v1/operations?id=eq.${bOp.id}`, { method: "DELETE", headers: { apikey: KEY, Authorization: `Bearer ${b.token}` } });
out.push("Тестовые операции удалены в конце прогона.\n");

console.log(out.join("\n"));
