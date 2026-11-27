import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/errors";
import { requireAdmin } from "@/lib/auth";
import { sendReminderNow } from "@/lib/booking-service";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const result = await sendReminderNow(id);

    return NextResponse.json({
      ...result,
      message: result.skipped
        ? "Telegram не настроен: добавьте TELEGRAM_BOT_TOKEN"
        : result.sent
          ? "Напоминание отправлено"
          : "Не удалось отправить напоминание",
    });
  } catch (error) {
    return errorResponse(error);
  }
}
