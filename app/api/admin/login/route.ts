import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { ApiError, errorResponse } from "@/lib/errors";
import { ADMIN_COOKIE, createAdminSession } from "@/lib/auth";

const schema = z.object({
  login: z.string().min(1),
  password: z.string().min(1),
});

const attempts = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 15 * 60_000;
const MAX_ATTEMPTS = 5;

function checkRateLimit(key: string): void {
  const now = Date.now();
  const current = attempts.get(key);

  if (!current || current.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }

  if (current.count >= MAX_ATTEMPTS) {
    throw new ApiError(
      429,
      "RATE_LIMITED",
      "Слишком много попыток. Попробуйте через 15 минут.",
    );
  }

  current.count += 1;
}

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    checkRateLimit(ip);

    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(400, "VALIDATION", "Введите логин и пароль");
    }

    const expectedLogin = process.env.ADMIN_LOGIN;
    const passwordHash = process.env.ADMIN_PASSWORD_HASH_B64
      ? Buffer.from(process.env.ADMIN_PASSWORD_HASH_B64, "base64").toString("utf8")
      : process.env.ADMIN_PASSWORD_HASH;

    if (!expectedLogin || !passwordHash) {
      throw new ApiError(
        500,
        "ADMIN_NOT_CONFIGURED",
        "Админка не настроена: задайте ADMIN_LOGIN и ADMIN_PASSWORD_HASH",
      );
    }

    const loginOk = parsed.data.login === expectedLogin;
    const passwordOk = await bcrypt.compare(parsed.data.password, passwordHash);

    if (!loginOk || !passwordOk) {
      throw new ApiError(401, "UNAUTHORIZED", "Неверный логин или пароль");
    }

    attempts.delete(ip);

    const response = NextResponse.json({ ok: true });
    response.cookies.set(ADMIN_COOKIE, createAdminSession(), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 8 * 60 * 60,
    });

    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
