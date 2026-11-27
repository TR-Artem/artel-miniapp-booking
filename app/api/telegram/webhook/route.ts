import { NextRequest, NextResponse } from "next/server";
import { sendTelegramMessage } from "@/lib/telegram";

export async function POST(req: NextRequest) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (
    secret &&
    req.headers.get("x-telegram-bot-api-secret-token") !== secret
  ) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const update = (await req.json().catch(() => null)) as {
    message?: {
      chat?: { id?: number };
      text?: string;
    };
  } | null;

  const chatId = update?.message?.chat?.id;
  const text = update?.message?.text?.trim();

  if (chatId && text === "/start") {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL;
    const keyboard = appUrl
      ? {
          inline_keyboard: [
            [{ text: "Записаться", web_app: { url: appUrl } }],
          ],
        }
      : undefined;

    await sendTelegramMessage(
      chatId,
      "Здравствуйте! Это демо-салон «Астра».\n\nЗапишитесь за 30 секунд — без звонков и приложений.",
      keyboard,
    );
  }

  return NextResponse.json({ ok: true });
}
