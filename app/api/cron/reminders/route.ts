import { NextRequest, NextResponse } from "next/server";
import { ApiError, errorResponse } from "@/lib/errors";
import { sendDueReminders } from "@/lib/reminders";

export async function GET(req: NextRequest) {
  try {
    const secret = process.env.CRON_SECRET;
    if (!secret) {
      throw new ApiError(500, "CRON_NOT_CONFIGURED", "CRON_SECRET не задан");
    }

    if (req.headers.get("authorization") !== `Bearer ${secret}`) {
      throw new ApiError(401, "UNAUTHORIZED", "Неверный секрет cron");
    }

    const result = await sendDueReminders();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return errorResponse(error);
  }
}
