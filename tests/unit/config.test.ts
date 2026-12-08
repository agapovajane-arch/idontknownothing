import { afterEach, expect, test, vi } from "vitest";
import { supabaseConfig } from "@/lib/supabase/config";

const URL_OK = "https://abcdefgh.supabase.co";
const KEY_OK = "sb_publishable_abc123-XYZ";

afterEach(() => vi.unstubAllEnvs());

function withEnv(url: string, key: string) {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", key);
}

test("правильные адрес и publishable key принимаются", () => {
  withEnv(URL_OK, KEY_OK);
  expect(supabaseConfig()).toEqual({ url: URL_OK, key: KEY_OK });
});

test.each([
  ["адрес в кавычках", `"${URL_OK}"`, KEY_OK],
  ["адрес без https://", "abcdefgh.supabase.co", KEY_OK],
  ["ключ с пробелом в конце", URL_OK, `${KEY_OK} `],
  ["переменные перепутаны", KEY_OK, URL_OK],
])("%s — конфиг не используется, в лог пишется понятная причина без значений", (_name, url, key) => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  withEnv(url, key);
  expect(supabaseConfig()).toBeNull();
  expect(log).toHaveBeenCalledOnce();
  const message = String(log.mock.calls[0][0]);
  expect(message).toContain("[kopilka] supabaseConfig failed");
  expect(message).not.toContain("abcdefgh");
  log.mockRestore();
});
