const token = process.env.TELEGRAM_BOT_TOKEN;
const appUrl =
  process.env.NEXT_PUBLIC_APP_URL || "https://artel-miniapp-booking.vercel.app";
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;

if (!token) {
  console.error("Нужен TELEGRAM_BOT_TOKEN от @BotFather.");
  console.error(
    "Пример: TELEGRAM_BOT_TOKEN=123:ABC TELEGRAM_WEBHOOK_SECRET=... npm run telegram:setup",
  );
  process.exit(1);
}

async function call(method, body) {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.ok === false) {
    throw new Error(`${method}: ${data.description || response.status}`);
  }
  return data.result;
}

const me = await call("getMe", {});
const webhook = await call("setWebhook", {
  url: `${appUrl}/api/telegram/webhook`,
  secret_token: secret || undefined,
  allowed_updates: ["message"],
});
const menu = await call("setChatMenuButton", {
  menu_button: {
    type: "web_app",
    text: "Записаться",
    web_app: { url: appUrl },
  },
});

console.log("Бот:", me.username ? `@${me.username}` : me.first_name);
console.log("Webhook:", webhook ? "установлен" : "не установлен");
console.log("Кнопка меню:", menu ? "установлена" : "не установлена");
console.log("Приложение:", appUrl);
