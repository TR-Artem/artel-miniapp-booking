"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { apiFetch } from "@/lib/api-client";

const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export function LoginForm() {
  const router = useRouter();
  const [login, setLogin] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      await apiFetch("/api/admin/login", {
        method: "POST",
        body: JSON.stringify({ login, password }),
      });
      router.replace("/admin");
      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Не удалось войти",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-100 px-5">
      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500"
        >
          <ArrowLeft size={16} />
          К приложению
        </Link>

        <div className="card p-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-white">
            <LockKeyhole size={22} />
          </div>
          <h1 className="mt-4 text-xl font-bold text-ink">Админка · Астра</h1>
          <p className="mt-1 text-sm text-slate-500">
            Демо-салон. Вход для администратора.
          </p>

          <form onSubmit={submit} className="mt-6 space-y-3">
            <div>
              <label className="label" htmlFor="login">
                Логин
              </label>
              <input
                id="login"
                className="input mt-1.5"
                value={login}
                onChange={(event) => setLogin(event.target.value)}
                autoComplete="username"
              />
            </div>
            <div>
              <label className="label" htmlFor="password">
                Пароль
              </label>
              <input
                id="password"
                type="password"
                className="input mt-1.5"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="btn-primary"
              disabled={loading || !password}
            >
              {loading ? "Входим..." : "Войти"}
            </button>
          </form>

          {demoMode && (
            <p className="mt-4 rounded-xl bg-slate-50 p-3 text-center text-xs leading-5 text-slate-500">
              Демо-доступ: <b>admin</b> / <b>admin123</b>
            </p>
          )}
        </div>

        <p className="mt-4 text-center text-[11px] text-slate-400">
          Демо-проект · данные вымышленные
        </p>
      </div>
    </div>
  );
}
