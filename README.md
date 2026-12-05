# Астра — Telegram Mini App для записи

Демо-проект студии «Артель»: запись в салон за три экрана, бонусы и напоминания. Бизнес и данные вымышленные, это не коммерческий клиент.

**Стек:** Next.js 16, React 19, TypeScript, Prisma 6, PostgreSQL, Tailwind CSS 4, Telegram WebApp, Vercel.

**Живое демо:** https://artel-miniapp-booking.vercel.app  
**Демо-вход:** https://artel-miniapp-booking.vercel.app/api/demo/login  
**Админка:** https://artel-miniapp-booking.vercel.app/admin/login · `admin` / `admin123`  
**Бот:** https://t.me/krasotaMebot

---

## Что умеет

- Каталог услуг по двум филиалам, выбор мастера.
- Свободные слоты на 14 дней с шагом 30 минут.
- Запись в транзакции: двойная запись на один слот невозможна.
- Бонусы: 5% после визита, списание до 30% стоимости.
- «Мои записи», отмена и перенос не позднее чем за 3 часа.
- Клиентский перенос, повтор записи и файл `.ics` для календаря.
- Админка: записи на день, фильтры по мастеру и статусу, экспорт CSV, завершение визита, перенос, отмена, напоминание.
- Автонапоминание за 24 часа через cron.
- Фото мастеров и салона, тёмная тема Telegram.
- Аналитика воронки через `dataLayer` / Яндекс.Метрику, health-check и отчёты об ошибках в Sentry.
- Демо-режим: вход без Telegram, плашка «Демо», сброс данных.

## Дизайн

Editorial Beauty / Quiet Luxury: спокойная палитра, контраст серифа и гротеска, много воздуха, без градиентов и теней.

| Что | Значение |
|---|---|
| Фон | `#F9F8F6` (алебастр), текст `#1C1C1E` (графит) |
| Акцент | `#B0806F` (терракота) — только линии и индикаторы; текстовый акцент `#8A5A4C` |
| Вторичный фон | `#EFE7DF` |
| Заголовки | Cormorant Garamond (`--font-display`) — категории, названия услуг, дата |
| Интерфейс | Manrope (`--font-sans`) — кнопки, цены, время, подписи |
| Карточки услуг | крупные (фото 4:3) для окрашивания и массажа, список с разделителями `1px ink/10` для остальных |
| Выбор | кнопка «Выбрать» → «Выбрано» с тактильным откликом |
| Запись | нижняя панель → шторка с мастером, датой и временем; в Telegram используется нативная `MainButton` |
| Анимации | `cubic-bezier(0.22, 1, 0.36, 1)`, масштаб `0.98` при нажатии, скелетоны при загрузке |

Тёмная тема — те же токены с инверсией (графит ↔ алебастр). `prefers-reduced-motion` отключает движение.

## Скриншоты

| Экран | Файл |
|---|---|
| Главная | `docs/screenshots/01-home.jpeg` |
| Главная, тёмная тема | `docs/screenshots/08-home-dark.jpeg` |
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
| `DATABASE_URL` | PostgreSQL, локально или Neon (pooled) |
| `DIRECT_URL` | Прямое подключение для миграций (Neon без `-pooler`) |
| `TELEGRAM_BOT_TOKEN` | токен бота от @BotFather |
| `TELEGRAM_WEBHOOK_SECRET` | секрет заголовка webhook |
| `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` | username бота |
| `NEXT_PUBLIC_APP_URL` | публичный адрес приложения |
| `ADMIN_LOGIN` | логин администратора |
| `ADMIN_PASSWORD_HASH` | bcrypt-хеш, `$` экранировать как `\$` |
| `ADMIN_PASSWORD_HASH_B64` | тот же хеш в base64; надёжнее для Vercel |
| `AUTH_SECRET` | подпись cookie администратора |
| `CRON_SECRET` | защита `/api/cron/reminders` |
| `DEMO_MODE` | `true` — вход без Telegram и сброс данных |
| `NEXT_PUBLIC_DEMO_MODE` | показывает демо-кнопки в интерфейсе |
| `SALON_TIMEZONE` | часовой пояс салона, по умолчанию `Europe/Moscow` |
| `NEXT_PUBLIC_METRIKA_ID` | необязательный ID Яндекс.Метрики |
| `SENTRY_DSN` | необязательный DSN Sentry для ошибок API |
| `HEALTH_URL` | адрес для `npm run health`, по умолчанию прод |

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
| `npm run smoke` | 13 сквозных проверок API на запущенном сервере |
| `npm run test:e2e` | Playwright: запись, админка, CSV, тёмная тема, axe |
| `npm run mobile:check` | проверка 390/320 px и ошибок консоли |
| `npm run video` | запись демо-видео в `docs/video/demo.webm` |
| `npm run health` | проверка `/api/health` |
| `npm run telegram:setup` | webhook и кнопка меню для бота |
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

Текущий демо-бот: **@krasotaMebot** — webhook и кнопка меню настроены.

1. Создать бота у @BotFather, получить токен.
2. Добавить в Vercel: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`.
3. Выполнить одну команду — она ставит webhook и кнопку меню:

```bash
TELEGRAM_BOT_TOKEN="<token>" \
TELEGRAM_WEBHOOK_SECRET="<secret>" \
NEXT_PUBLIC_APP_URL="https://artel-miniapp-booking.vercel.app" \
npm run telegram:setup
```

4. Проверить вход: `initData` валидируется на сервере по HMAC-SHA256, `auth_date` — не старше 24 часов.
5. Открыть бота, нажать «Записаться» и проверить сценарий внутри Telegram WebView.

Без токена приложение работает в демо-режиме, сообщения в Telegram не отправляются.

---

## Деплой на Vercel + Neon

1. Создать PostgreSQL в [Neon](https://neon.tech) и скопировать pooled и direct URL.
2. Заполнить переменные окружения в Vercel: `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `CRON_SECRET`, `ADMIN_LOGIN`, `ADMIN_PASSWORD_HASH_B64`, `DEMO_MODE`, `NEXT_PUBLIC_DEMO_MODE`, `NEXT_PUBLIC_APP_URL`.
3. Применить схему и загрузить демо-данные:

```bash
DATABASE_URL="<pooled>" DIRECT_URL="<direct>" npx prisma migrate deploy
DATABASE_URL="<direct>" npm run db:seed
```

4. Задеплоить:

```bash
npx vercel --prod
```

5. Cron уже описан в `vercel.json`: `/api/cron/reminders` ежедневно в 07:00 UTC (10:00 МСК). На Hobby cron выполняется раз в сутки; для демо этого достаточно.
6. Проверить прод: `BASE_URL="https://<домен>" npm run smoke`.

> Текущий прод использует отдельную схему `artel_miniapp` в существующей Neon-базе. На этом эндпоинте `prisma migrate deploy` рвёт соединение (P1017), поэтому схема применена SQL из `prisma migrate diff` через `psql`. Для нового окружения лучше создать отдельный Neon-проект и использовать обычный `migrate deploy`.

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

Задеплоено 27.11.2026: https://artel-miniapp-booking.vercel.app. Локальные проверки: build, lint, 11 unit, 13 smoke, 4 E2E, axe без serious/critical. Тёмная тема, фото, перенос клиентом, `.ics`, CSV и health готовы.

Telegram-бот подключён: @krasotaMebot, webhook и меню настроены. Осталось пройти сценарий внутри Telegram WebView на iPhone и Android. Аудит зависимостей: 4 high в Prisma-тулинге, закрываются только мажорным обновлением Prisma 7.

> Токен бота не хранится в репозитории. Если он где-то засветился — перевыпустите через BotFather и обновите `TELEGRAM_BOT_TOKEN` в Vercel, затем повторите `npm run telegram:setup`.

> Демо-доступ `admin` / `admin123` опубликован намеренно. Для реального клиента смените пароль и закройте `/admin`.

Демо-фото: [RandomUser.me](https://randomuser.me) (портреты мастеров), интерьер — [Unsplash](https://unsplash.com) (free license). Фото услуг — Wikimedia Commons, авторы и лицензии в [`public/services/CREDITS.md`](public/services/CREDITS.md).
