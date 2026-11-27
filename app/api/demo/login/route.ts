import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, errorResponse } from "@/lib/errors";
import { DEMO_COOKIE, DEMO_TELEGRAM_ID } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    if (process.env.DEMO_MODE !== "true") {
      throw new ApiError(404, "NOT_FOUND", "Демо-режим выключен");
    }

    const demo = await prisma.client.findUnique({
      where: { telegramId: DEMO_TELEGRAM_ID },
    });
    if (!demo) {
      throw new ApiError(
        500,
        "DEMO_NOT_SEEDED",
        "Демо-данные не загружены. Выполните npm run db:seed",
      );
    }

    const requested = req.nextUrl.searchParams.get("next") || "/";
    const target = requested.startsWith("/") && !requested.startsWith("//") ? requested : "/";

    const response = NextResponse.redirect(new URL(target, req.url));
    response.cookies.set(DEMO_COOKIE, "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
