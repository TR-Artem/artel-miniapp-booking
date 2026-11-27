import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import type { Client } from "@prisma/client";
import type { NextRequest } from "next/server";
import { prisma } from "./prisma";
import { ApiError } from "./errors";
import { validateInitData, type TelegramUser } from "./telegram";

export const ADMIN_COOKIE = "admin_session";
export const DEMO_COOKIE = "demo_client";
export const DEMO_TELEGRAM_ID = BigInt(999_000_001);
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

function authSecret(): string {
  return process.env.AUTH_SECRET || "artel-demo-secret-change-me";
}

function sign(payload: string): string {
  return createHmac("sha256", authSecret()).update(payload).digest("base64url");
}

export function createAdminSession(): string {
  const payload = Buffer.from(
    JSON.stringify({ sub: "admin", exp: Date.now() + SESSION_TTL_MS }),
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifyAdminSession(token: string | undefined): boolean {
  if (!token) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;

  const expected = sign(payload);
  if (signature.length !== expected.length) return false;
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    return false;
  }

  try {
    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { exp?: number };
    return typeof data.exp === "number" && data.exp > Date.now();
  } catch {
    return false;
  }
}

export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  return verifyAdminSession(store.get(ADMIN_COOKIE)?.value);
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) {
    throw new ApiError(401, "UNAUTHORIZED", "Требуется вход администратора");
  }
}

async function upsertTelegramClient(user: TelegramUser): Promise<Client> {
  const name = [user.first_name, user.last_name].filter(Boolean).join(" ").trim();
  return prisma.client.upsert({
    where: { telegramId: BigInt(user.id) },
    update: { firstName: name || "Гость" },
    create: {
      telegramId: BigInt(user.id),
      firstName: name || "Гость",
    },
  });
}

async function getDemoClient(): Promise<Client | null> {
  return prisma.client.findUnique({ where: { telegramId: DEMO_TELEGRAM_ID } });
}

export async function getClientFromRequest(req: NextRequest): Promise<Client | null> {
  const initData = req.headers.get("x-telegram-init-data");
  const botToken = process.env.TELEGRAM_BOT_TOKEN;

  if (initData && botToken) {
    const user = validateInitData(initData, botToken);
    if (user) return upsertTelegramClient(user);
  }

  if (process.env.DEMO_MODE === "true") {
    const demo = req.cookies.get(DEMO_COOKIE)?.value;
    if (demo === "1") return getDemoClient();
  }

  return null;
}

export async function requireClient(req: NextRequest): Promise<Client> {
  const client = await getClientFromRequest(req);
  if (!client) {
    throw new ApiError(
      401,
      "UNAUTHORIZED",
      "Откройте приложение в Telegram или войдите в демо-режим",
    );
  }
  return client;
}
