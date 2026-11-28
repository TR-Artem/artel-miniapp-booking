const BASE = process.env.BASE_URL || "http://localhost:3000";
const ADMIN_LOGIN = process.env.ADMIN_LOGIN || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

const results = [];

function check(name, ok, details = "") {
  results.push({ name, ok: Boolean(ok), details });
}

function cookieFrom(response, name) {
  const cookies = response.headers.getSetCookie?.() ?? [];
  for (const cookie of cookies) {
    if (cookie.startsWith(`${name}=`)) return cookie.split(";")[0];
  }
  return "";
}

function moscowDate(iso) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Moscow",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

async function json(response) {
  return response.json().catch(() => ({}));
}

async function main() {
  const servicesResponse = await fetch(`${BASE}/api/services`);
  const services = await json(servicesResponse);
  check("Каталог услуг", servicesResponse.ok && services.services?.length > 0, `${services.services?.length ?? 0} услуг`);

  const mastersResponse = await fetch(`${BASE}/api/masters?serviceId=svc_central_cut`);
  const masters = await json(mastersResponse);
  check("Мастера услуги", mastersResponse.ok && masters.masters?.length > 0, `${masters.masters?.length ?? 0} мастеров`);

  const slotsResponse = await fetch(`${BASE}/api/slots?masterId=mst_irina&serviceId=svc_central_cut`);
  const slots = await json(slotsResponse);
  const slot = slots.days?.flatMap((day) => day.slots ?? []).find(
    (item) => new Date(item.startAt).getTime() > Date.now() + 4 * 60 * 60_000,
  );
  check("Свободные слоты", slotsResponse.ok && Boolean(slot), slot?.startAt ?? "нет слотов");

  if (!slot) return;

  const demoLogin = await fetch(`${BASE}/api/demo/login?next=/`, { redirect: "manual" });
  const demoCookie = cookieFrom(demoLogin, "demo_client");
  check("Демо-вход", Boolean(demoCookie), demoCookie ? "cookie получен" : "cookie нет");

  const meResponse = await fetch(`${BASE}/api/me`, { headers: { cookie: demoCookie } });
  const me = await json(meResponse);
  check("Профиль клиента", meResponse.ok && typeof me.client?.bonusBalance === "number", `${me.client?.bonusBalance ?? "-"} бонусов`);

  const body = JSON.stringify({
    serviceId: "svc_central_cut",
    masterId: "mst_irina",
    startAt: slot.startAt,
    clientName: "Смоук Тест",
    clientPhone: "+7 900 000-00-77",
    bonusUsed: 0,
  });
  const headers = { "content-type": "application/json", cookie: demoCookie };

  const first = await fetch(`${BASE}/api/bookings`, { method: "POST", headers, body });
  const firstData = await json(first);
  check("Создание записи", first.status === 201, `HTTP ${first.status}`);

  const second = await fetch(`${BASE}/api/bookings`, { method: "POST", headers, body });
  check(
    "Идемпотентность повторной отправки",
    second.status === 200 || second.status === 409,
    `HTTP ${second.status} (дубль не создаёт вторую запись)`,
  );


  const bookingId = firstData.booking?.id;
  let bookingStartAt = firstData.booking?.startAt;

  if (bookingId) {
    const laterSlotsResponse = await fetch(`${BASE}/api/slots?masterId=mst_irina&serviceId=svc_central_cut`);
    const laterSlots = await json(laterSlotsResponse);
    const newSlot = laterSlots.days
      ?.flatMap((day) => day.slots ?? [])
      .find((item) => item.startAt !== slot.startAt);

    if (newSlot) {
      const rescheduled = await fetch(`${BASE}/api/bookings/${bookingId}/reschedule`, {
        method: "POST",
        headers,
        body: JSON.stringify({ startAt: newSlot.startAt }),
      });
      const rescheduledData = await json(rescheduled);
      check("Перенос записи клиентом", rescheduled.ok, `HTTP ${rescheduled.status}`);
      if (rescheduled.ok) bookingStartAt = rescheduledData.booking?.startAt;
    } else {
      check("Перенос записи клиентом", false, "нет второго слота");
    }

    const ics = await fetch(`${BASE}/api/bookings/${bookingId}/ics`, {
      headers: { cookie: demoCookie },
    });
    const icsText = await ics.text();
    check(
      "Файл календаря .ics",
      ics.ok && icsText.includes("BEGIN:VCALENDAR") && icsText.includes("BEGIN:VEVENT"),
      `HTTP ${ics.status}`,
    );
  }

  const adminLogin = await fetch(`${BASE}/api/admin/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ login: ADMIN_LOGIN, password: ADMIN_PASSWORD }),
  });
  const adminCookie = cookieFrom(adminLogin, "admin_session");
  check("Вход в админку", adminLogin.ok && Boolean(adminCookie), `HTTP ${adminLogin.status}`);

  if (bookingId) {
    const date = moscowDate(bookingStartAt);
    const day = await fetch(`${BASE}/api/admin/bookings?date=${date}`, {
      headers: { cookie: adminCookie },
    });
    const dayData = await json(day);
    check("Запись видна в админке", day.ok && dayData.bookings?.some((item) => item.id === bookingId), date);

    const complete = await fetch(`${BASE}/api/admin/bookings/${bookingId}/complete`, {
      method: "POST",
      headers: { cookie: adminCookie },
    });
    const completed = await json(complete);
    check("Завершение визита", complete.ok && completed.booking?.status === "COMPLETED", `+${completed.bonusEarned ?? 0} бонусов`);
  }

  const reset = await fetch(`${BASE}/api/admin/demo/reset`, {
    method: "POST",
    headers: { cookie: adminCookie },
  });
  check("Сброс демо-данных", reset.ok, `HTTP ${reset.status}`);

  console.log("");
  for (const result of results) {
    console.log(`${result.ok ? "PASS" : "FAIL"}  ${result.name}${result.details ? ` — ${result.details}` : ""}`);
  }

  const failed = results.filter((result) => !result.ok);
  console.log(`\n${results.length - failed.length}/${results.length} проверок пройдено`);
  if (failed.length > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
