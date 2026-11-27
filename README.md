# Астра — Telegram Mini App для записи

Демо-проект студии «Артель»: запись в салон за три экрана, бонусы и напоминания. Бизнес и данные вымышленные, это не коммерческий клиент.

**Стек:** Next.js 16, React 19, TypeScript, Prisma 6, PostgreSQL, Tailwind CSS 4, Telegram WebApp, Vercel.

---

## Что умеет

- Каталог услуг по двум филиалам, выбор мастера.
- Свободные слоты на 14 дней с шагом 30 минут.
- Запись в транзакции: двойная запись на один слот невозможна.
- Бонусы: 5% после визита, списание до 30% стоимости.
- «Мои записи», отмена не позднее чем за 3 часа.
- Админка: записи на день, завершение визита, перенос, отмена, напоминание.
- Автонапоминание за 24 часа через cron.
- Демо-режим: вход без Telegram, плашка «Демо», сброс данных.

## Скриншоты

| Экран | Файл |
|---|---|
| Главная | `docs/screenshots/01-home.jpeg` |
| Услуги | `docs/screenshots/02-services.jpeg` |
| Мастер и время | `docs/screenshots/03-booking.jpeg` |
| Подтверждение | `docs/screenshots/04-confirm.jpeg` |
| Успех | `docs/screenshots/05-success.jpeg` |
| Мои записи | `docs/screenshots/06-my-bookings.jpeg` |
| Админка | `docs/screenshots/07-admin.jpeg` |
| Перенос записи | `docs/screenshots/08-admin-reschedule.jpeg` |

---

## Быстрый старт

Нужны Node.js 22+ и PostgreSQL 16.

```bash
npm install
cp .env.example .env
# заполнить DATABASE_URL и секреты

npx prisma migrate dev --name init
npm run db:seed
npm run dev
```

Открыть:

- приложение: http://localhost:3000
- демо-вход: http://localhost:3000/api/demo/login
- админка: http://localhost:3000/admin/login

Демо-доступы по умолчанию: `admin` / `admin123` (если хеш в `.env` создан для этого пароля).

### Переменные окружения

| Переменная | Назначение |
|---|---|
| `DATABASE_URL` | PostgreSQL, локально или Neon |
| `TELEGRAM_BOT_TOKEN` | токен бота от @BotFather |
| `TELEGRAM_WEBHOOK_SECRET` | секрет заголовка webhook |
| `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` | username бота |
| `NEXT_PUBLIC_APP_URL` | публичный адрес приложения |
| `ADMIN_LOGIN` | логин администратора |
| `ADMIN_PASSWORD_HASH` | bcrypt-хеш, `$` экранировать как `\$` |
| `AUTH_SECRET` | подпись cookie администратора |
| `CRON_SECRET` | защита `/api/cron/reminders` |
| `DEMO_MODE` | `true` — вход без Telegram и сброс данных |
| `NEXT_PUBLIC_DEMO_MODE` | показывает демо-кнопки в интерфейсе |
| `SALON_TIMEZONE` | часовой пояс салона, по умолчанию `Europe/Moscow` |

Хеш пароля:

```bash
npm run hash -- "admin123"
```

В `.env` символы `$` нужно экранировать: `ADMIN_PASSWORD_HASH="\$2b\$10\$..."`.

---

## Скрипты

| Команда | Что делает |
|---|---|
| `npm run dev` | dev-сервер |
| `npm run build` | production-сборка |
| `npm start` | production-сервер |
| `npm test` | unit-тесты слотов, бонусов, телефонов |
| `npm run lint` | ESLint |
| `npm run db:migrate` | миграции Prisma |
| `npm run db:seed` | демо-данные |
| `npm run db:studio` | Prisma Studio |
| `npm run smoke` | сквозная проверка API на запущенном сервере |
| `npm run hash -- "пароль"` | bcrypt-хеш для админки |

---

## Архитектура

```
app/
  (app)/            # Mini App: главная, услуги, запись, подтверждение, мои записи
  admin/            # вход и панель администратора
  api/              # REST API
components/         # AppShell, карточки, заголовки
lib/
  booking-service.ts  # создание, отмена, перенос, завершение визита
  availability.ts     # генерация слотов, проверка графика
  slots.ts            # чистая логика слотов (покрыта тестами)
  bonuses.ts          # начисление и лимит списания
  telegram.ts         # initData, сообщения бота
  auth.ts             # клиентская и админская авторизация
  seed.ts             # демо-данные
prisma/
  schema.prisma
  migrations/
  seed.ts
```

### Как защищена запись от гонки

Каждая запись занимает ячейки по 30 минут в `BookingSlot` с уникальным индексом `(masterId, startAt)`. Два одновременных запроса на один слот: один получает `201`, второй — `409 SLOT_TAKEN`. Запись на 90 минут занимает три ячейки, поэтому пересечение по времени тоже невозможно.

### Правила

- Слоты: 14 дней, шаг 30 минут, запас до визита — 1 час.
- Отмена клиентом — не позднее чем за 3 часа.
- Бонусы: 5% от оплаченной суммы; списать можно до 30% стоимости.
- Баланс меняется только вместе с записью в `BonusTransaction`.
- Время в базе — UTC, на экране — Europe/Moscow.

---

## Telegram

1. Создать бота у @BotFather, получить токен.
2. Указать `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `NEXT_PUBLIC_APP_URL`.
3. Установить webhook:

```bash
curl "https://api.telegram.org/bot<TOKEN>/setWebhook" \
  -d "url=https://<APP_URL>/api/telegram/webhook" \
  -d "secret_token=<TELEGRAM_WEBHOOK_SECRET>"
```

4. В @BotFather: `/setmenubutton` → URL приложения.
5. Проверить вход: `initData` валидируется на сервере по HMAC-SHA256, `auth_date` — не старше 24 часов.

Без токена приложение работает в демо-режиме, сообщения в Telegram не отправляются.

---

## Деплой на Vercel + Neon

1. Создать бесплатную PostgreSQL в [Neon](https://neon.tech) и скопировать `DATABASE_URL`.
2. Заполнить переменные окружения в Vercel.
3. Применить схему и загрузить демо-данные:

```bash
DATABASE_URL="<neon-url>" npx prisma migrate deploy
DATABASE_URL="<neon-url>" npm run db:seed
```

4. Задеплоить:

```bash
npx vercel --prod
```

5. Cron уже описан в `vercel.json`: `/api/cron/reminders` ежедневно в 07:00 UTC (10:00 МСК). На Hobby cron выполняется раз в сутки; для демо этого достаточно.
6. После деплоя указать `NEXT_PUBLIC_APP_URL` и обновить webhook.

> Демо-данные в продакшене вымышленные. Не загружайте туда реальные персональные данные.

---

## Проверка

```bash
npm test
npm run smoke
```

`npm run smoke` проверяет: каталог, слоты, демо-вход, создание записи, защиту от повторной записи, вход в админку, завершение визита и сброс демо-данных.

Ручные тест-кейсы T-01…T-17 — в техническом ТЗ `../AI-Buiss/кейсы/ТЗ_MiniApp_разработка.md`.

---

## Ограничения демо

Оплата, фискализация, SMS, интеграция с 1С/CRM, мультиязычность и push вне Telegram не реализованы. Это осознанно: цель — показать сквозной сценарий записи и бонусов.

---

## Статус

Реализовано и проверено локально 27.11.2026. Production-деплой, Telegram-бот и видео 60–90 секунд остаются следующими шагами.
