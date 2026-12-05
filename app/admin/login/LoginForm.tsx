"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CircleAlert, Eye, EyeOff, Loader2 } from "lucide-react";
import { apiFetch } from "@/lib/api-client";

const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export function LoginForm() {
  const router = useRouter();
  const [login, setLogin] = useState("admin");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось войти");
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-surface px-5 py-10">
      <div className="relative w-full max-w-sm">
        <Link href="/" className="animate-fade-up mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-stone-500 transition hover:text-brand-dark">
          <ArrowLeft size={15} />
          К приложению
        </Link>

        <form
          onSubmit={submit}
          className="animate-fade-up rounded-lg border border-ink/10 bg-white p-7"
          style={{ animationDelay: "0.08s" }}
        >
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#1c1612] font-serif text-xl text-[#f6f1ea]">
              А
            </span>
            <div>
              <h1 className="font-serif text-[19px] leading-snug text-ink">Вход для администратора</h1>
              <p className="text-xs text-stone-500">Салон «Астра» · демо</p>
            </div>
          </div>

          <div className="mt-7 space-y-4">
            <div>
              <label className="label mb-1.5 block" htmlFor="login">Логин</label>
              <input
                id="login"
                className="input"
                value={login}
                onChange={(event) => setLogin(event.target.value)}
                autoComplete="username"
              />
            </div>
            <div>
              <label className="label mb-1.5 block" htmlFor="password">Пароль</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  className="input pr-12"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"}
                  className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-stone-400 transition hover:bg-blush hover:text-brand-dark"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="animate-scale-in flex items-start gap-2.5 rounded-2xl bg-rose-50 p-3.5 text-sm text-rose-700 ring-1 ring-rose-200/60">
                <CircleAlert size={17} className="mt-px shrink-0" />
                {error}
              </div>
            )}
          </div>

          <button type="submit" className="btn-primary mt-7" disabled={loading || !password}>
            {loading && <Loader2 size={18} className="animate-spin" />}
            {loading ? "Проверяем…" : "Войти"}
          </button>

          {demoMode && (
            <div className="mt-5 flex items-center justify-between rounded-2xl bg-stone-50 px-4 py-3 text-xs text-stone-500 ring-1 ring-stone-900/5">
              <span>Демо-доступ</span>
              <span className="font-mono text-stone-700">admin / admin123</span>
            </div>
          )}
        </form>

        <p className="animate-fade-in mt-5 text-center text-[11px] text-stone-400" style={{ animationDelay: "0.3s" }}>
          Демо-проект · данные вымышленные
        </p>
      </div>
    </div>
  );
}
