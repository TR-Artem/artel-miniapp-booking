import type { PrismaClient } from "@prisma/client";
import { calcEarned } from "./bonuses";
import {
  addDaysToDateString,
  localDateString,
  weekdayIndexMondayFirst,
  zonedDateTime,
} from "./time";

const TZ = "Europe/Moscow";

const SERVICE_DEFS = [
  {
    key: "cut",
    category: "Волосы",
    name: "Стрижка",
    description: "Стрижка и укладка",
    priceKopecks: 350_000,
    durationMin: 60,
  },
  {
    key: "color",
    category: "Волосы",
    name: "Окрашивание",
    description: "Окрашивание в один тон",
    priceKopecks: 650_000,
    durationMin: 120,
  },
  {
    key: "styling",
    category: "Волосы",
    name: "Укладка",
    description: "Укладка перед выходом",
    priceKopecks: 250_000,
    durationMin: 30,
  },
  {
    key: "manicure",
    category: "Ногти",
    name: "Маникюр",
    description: "Маникюр с покрытием",
    priceKopecks: 300_000,
    durationMin: 60,
  },
  {
    key: "pedicure",
    category: "Ногти",
    name: "Педикюр",
    description: "Педикюр с покрытием",
    priceKopecks: 400_000,
    durationMin: 90,
  },
  {
    key: "massage",
    category: "Тело",
    name: "Массаж",
    description: "Расслабляющий массаж",
    priceKopecks: 450_000,
    durationMin: 60,
  },
] as const;

const SALONS = [
  {
    key: "central",
    name: "Астра · Центральный",
    city: "Москва",
    address: "ул. Демо, 1",
  },
  {
    key: "north",
    name: "Астра · Северный",
    city: "Москва",
    address: "ул. Примерная, 12",
  },
] as const;

const INTERVALS = [
  { startMin: 600, endMin: 840 },
  { startMin: 900, endMin: 1200 },
];

const MASTERS = [
  {
    key: "irina",
    salon: "central",
    name: "Ирина",
    specialization: "Парикмахер-стилист",
    services: ["cut", "color", "styling"],
    days: [0, 1, 2, 3, 4, 5],
  },
  {
    key: "olga",
    salon: "central",
    name: "Ольга",
    specialization: "Мастер ногтевого сервиса",
    services: ["manicure", "pedicure"],
    days: [1, 2, 3, 4, 5],
  },
  {
    key: "marina",
    salon: "north",
    name: "Марина",
    specialization: "Парикмахер-стилист",
    services: ["cut", "color", "styling"],
    days: [0, 1, 2, 3, 4],
  },
  {
    key: "dmitry",
    salon: "north",
    name: "Дмитрий",
    specialization: "Массажист",
    services: ["massage"],
    days: [2, 3, 4, 5, 6],
  },
  {
    key: "ekaterina",
    salon: "central",
    name: "Екатерина",
    specialization: "Колорист",
    services: ["cut", "color", "styling"],
    days: [1, 2, 3, 4, 5, 6],
  },
  {
    key: "natalia",
    salon: "central",
    name: "Наталья",
    specialization: "Мастер маникюра и педикюра",
    services: ["manicure", "pedicure"],
    days: [0, 1, 2, 3, 4],
  },
  {
    key: "alexey",
    salon: "central",
    name: "Алексей",
    specialization: "Массажист",
    services: ["massage"],
    days: [0, 2, 4, 5],
  },
  {
    key: "elena",
    salon: "north",
    name: "Елена",
    specialization: "Парикмахер-стилист",
    services: ["cut", "color", "styling"],
    days: [1, 3, 4, 5, 6],
  },
  {
    key: "victoria",
    salon: "north",
    name: "Виктория",
    specialization: "Мастер маникюра и педикюра",
    services: ["manicure", "pedicure"],
    days: [0, 2, 3, 4, 6],
  },
] as const;

type MasterKey = (typeof MASTERS)[number]["key"];
type ServiceKey = (typeof SERVICE_DEFS)[number]["key"];
type SalonKey = (typeof SALONS)[number]["key"];

type SeedMaster = {
  id: string;
  salonKey: SalonKey;
  days: number[];
};

type SeedClient = {
  id: string;
  firstName: string;
  phone: string | null;
};

type SeedService = {
  id: string;
  priceKopecks: number;
  durationMin: number;
};

export async function seedDemoData(prisma: PrismaClient) {
  await prisma.bonusTransaction.deleteMany();
  await prisma.bookingSlot.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.timeOff.deleteMany();
  await prisma.workSchedule.deleteMany();
  await prisma.masterService.deleteMany();
  await prisma.master.deleteMany();
  await prisma.service.deleteMany();
  await prisma.salon.deleteMany();
  await prisma.client.deleteMany();

  for (const salon of SALONS) {
    await prisma.salon.create({
      data: {
        id: `salon_${salon.key}`,
        name: salon.name,
        city: salon.city,
        address: salon.address,
        timezone: TZ,
      },
    });
  }

  const services: Record<string, Record<string, SeedService>> = {};

  for (const salon of SALONS) {
    services[salon.key] = {};
    for (const def of SERVICE_DEFS) {
      const created = await prisma.service.create({
        data: {
          id: `svc_${salon.key}_${def.key}`,
          salonId: `salon_${salon.key}`,
          category: def.category,
          name: def.name,
          description: def.description,
          priceKopecks: def.priceKopecks,
          durationMin: def.durationMin,
        },
      });
      services[salon.key][def.key] = {
        id: created.id,
        priceKopecks: created.priceKopecks,
        durationMin: created.durationMin,
      };
    }
  }

  const masters = {} as Record<MasterKey, SeedMaster>;

  for (const master of MASTERS) {
    await prisma.master.create({
      data: {
        id: `mst_${master.key}`,
        salonId: `salon_${master.salon}`,
        name: master.name,
        specialization: master.specialization,
        photoUrl: `/masters/${master.key}.jpg`,
      },
    });

    for (const serviceKey of master.services) {
      await prisma.masterService.create({
        data: {
          masterId: `mst_${master.key}`,
          serviceId: services[master.salon][serviceKey].id,
        },
      });
    }

    for (const day of master.days) {
      for (const interval of INTERVALS) {
        await prisma.workSchedule.create({
          data: {
            masterId: `mst_${master.key}`,
            weekday: day,
            startMin: interval.startMin,
            endMin: interval.endMin,
          },
        });
      }
    }

    masters[master.key] = {
      id: `mst_${master.key}`,
      salonKey: master.salon,
      days: [...master.days],
    };
  }

  const demo = await prisma.client.create({
    data: {
      id: "client_demo",
      telegramId: BigInt(999_000_001),
      firstName: "Демо",
      phone: "+79000000001",
    },
  });

  const anna = await prisma.client.create({
    data: {
      id: "client_anna",
      telegramId: BigInt(999_000_002),
      firstName: "Анна",
      phone: "+79000000002",
    },
  });

  const mikhail = await prisma.client.create({
    data: {
      id: "client_mikhail",
      telegramId: BigInt(999_000_003),
      firstName: "Михаил",
      phone: "+79000000003",
    },
  });

  await addWelcomeBonus(prisma, demo.id, 240);
  await addWelcomeBonus(prisma, anna.id, 1_200);

  const today = localDateString(new Date(), TZ);
  const occupied = new Set<string>();

  const findWorkingDate = (days: number[], minOffset: number): string => {
    for (let offset = minOffset; offset < minOffset + 21; offset += 1) {
      const dateStr = addDaysToDateString(today, offset);
      if (days.includes(weekdayIndexMondayFirst(dateStr))) return dateStr;
    }
    return addDaysToDateString(today, minOffset);
  };

  const addBooking = async (params: {
    client: SeedClient;
    masterKey: MasterKey;
    serviceKey: ServiceKey;
    offset: number;
    minutes: number;
    status: "CONFIRMED" | "COMPLETED" | "CANCELLED_BY_CLIENT" | "CANCELLED_BY_ADMIN";
  }) => {
    const master = masters[params.masterKey];
    const service = services[master.salonKey][params.serviceKey];
    const dateStr = findWorkingDate(master.days, params.offset);
    const startAt = zonedDateTime(dateStr, params.minutes, TZ);
    const endAt = new Date(startAt.getTime() + service.durationMin * 60_000);

    const cells: Date[] = [];
    for (let offset = 0; offset < service.durationMin; offset += 30) {
      cells.push(new Date(startAt.getTime() + offset * 60_000));
    }

    if (
      params.status === "CONFIRMED" &&
      cells.some((cell) => occupied.has(`${master.id}|${cell.toISOString()}`))
    ) {
      return null;
    }

    const bonusEarned =
      params.status === "COMPLETED"
        ? calcEarned(service.priceKopecks, 0)
        : 0;

    const booking = await prisma.booking.create({
      data: {
        clientId: params.client.id,
        masterId: master.id,
        serviceId: service.id,
        startAt,
        endAt,
        status: params.status,
        priceKopecks: service.priceKopecks,
        bonusEarned,
        clientName: params.client.firstName,
        clientPhone: params.client.phone ?? "",
        ...(params.status === "CANCELLED_BY_CLIENT" ||
        params.status === "CANCELLED_BY_ADMIN"
          ? { cancelledAt: new Date() }
          : {}),
      },
    });

    if (params.status === "CONFIRMED") {
      await prisma.bookingSlot.createMany({
        data: cells.map((cell) => ({
          masterId: master.id,
          startAt: cell,
          bookingId: booking.id,
        })),
      });
      for (const cell of cells) {
        occupied.add(`${master.id}|${cell.toISOString()}`);
      }
    }

    if (params.status === "COMPLETED" && bonusEarned > 0) {
      await prisma.client.update({
        where: { id: params.client.id },
        data: { bonusBalance: { increment: bonusEarned } },
      });
      await prisma.bonusTransaction.create({
        data: {
          clientId: params.client.id,
          bookingId: booking.id,
          amount: bonusEarned,
          type: "EARN",
        },
      });
    }

    return booking;
  };

  await addBooking({ client: demo, masterKey: "irina", serviceKey: "cut", offset: 1, minutes: 660, status: "CONFIRMED" });
  await addBooking({ client: anna, masterKey: "olga", serviceKey: "manicure", offset: 1, minutes: 930, status: "CONFIRMED" });
  await addBooking({ client: mikhail, masterKey: "marina", serviceKey: "color", offset: 2, minutes: 660, status: "CONFIRMED" });
  await addBooking({ client: demo, masterKey: "dmitry", serviceKey: "massage", offset: 2, minutes: 1080, status: "CONFIRMED" });
  await addBooking({ client: anna, masterKey: "irina", serviceKey: "styling", offset: 3, minutes: 780, status: "CONFIRMED" });
  await addBooking({ client: demo, masterKey: "olga", serviceKey: "pedicure", offset: 4, minutes: 660, status: "CONFIRMED" });
  await addBooking({ client: anna, masterKey: "marina", serviceKey: "cut", offset: 5, minutes: 930, status: "CONFIRMED" });
  await addBooking({ client: mikhail, masterKey: "dmitry", serviceKey: "massage", offset: 6, minutes: 660, status: "CONFIRMED" });
  await addBooking({ client: demo, masterKey: "irina", serviceKey: "color", offset: 7, minutes: 930, status: "CONFIRMED" });
  await addBooking({ client: anna, masterKey: "olga", serviceKey: "manicure", offset: 8, minutes: 1080, status: "CONFIRMED" });

  await addBooking({ client: mikhail, masterKey: "irina", serviceKey: "cut", offset: 2, minutes: 1020, status: "CANCELLED_BY_CLIENT" });
  await addBooking({ client: anna, masterKey: "dmitry", serviceKey: "massage", offset: 4, minutes: 900, status: "CANCELLED_BY_ADMIN" });

  await addBooking({ client: demo, masterKey: "irina", serviceKey: "cut", offset: -2, minutes: 660, status: "COMPLETED" });
  await addBooking({ client: anna, masterKey: "olga", serviceKey: "manicure", offset: -4, minutes: 960, status: "COMPLETED" });

  const irinaOffDate = findWorkingDate(masters.irina.days, 10);
  await prisma.timeOff.create({
    data: {
      masterId: masters.irina.id,
      date: new Date(`${irinaOffDate}T00:00:00.000Z`),
      startMin: 600,
      endMin: 840,
    },
  });

  const olgaOffDate = findWorkingDate(masters.olga.days, 11);
  await prisma.timeOff.create({
    data: {
      masterId: masters.olga.id,
      date: new Date(`${olgaOffDate}T00:00:00.000Z`),
      startMin: 900,
      endMin: 1200,
    },
  });

  return {
    salons: SALONS.length,
    services: SALONS.length * SERVICE_DEFS.length,
    masters: MASTERS.length,
    clients: 3,
    bookings: await prisma.booking.count(),
  };
}

async function addWelcomeBonus(
  prisma: PrismaClient,
  clientId: string,
  amount: number,
) {
  if (amount <= 0) return;
  await prisma.bonusTransaction.create({
    data: { clientId, amount, type: "EARN" },
  });
  await prisma.client.update({
    where: { id: clientId },
    data: { bonusBalance: { increment: amount } },
  });
}
