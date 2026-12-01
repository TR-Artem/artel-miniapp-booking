import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`select 1`;
    return NextResponse.json({
      ok: true,
      db: "ok",
      telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN),
      webhookSecret: Boolean(process.env.TELEGRAM_WEBHOOK_SECRET),
      time: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { ok: false, db: "error", time: new Date().toISOString() },
      { status: 503 },
    );
  }
}
