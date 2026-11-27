import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, errorResponse } from "@/lib/errors";
import { requireAdmin } from "@/lib/auth";
import {
  addDaysToDateString,
  localDateString,
  startOfLocalDayUtc,
} from "@/lib/time";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    const today = localDateString(new Date());
    const requestedFrom = req.nextUrl.searchParams.get("from");
    const requestedTo = req.nextUrl.searchParams.get("to");

    const from =
      requestedFrom && DATE_RE.test(requestedFrom)
        ? requestedFrom
        : addDaysToDateString(today, -6);
    const to =
      requestedTo && DATE_RE.test(requestedTo) ? requestedTo : today;

    if (from > to) {
      throw new ApiError(400, "VALIDATION", "Дата начала больше даты конца");
    }

    const start = startOfLocalDayUtc(from);
    const end = startOfLocalDayUtc(addDaysToDateString(to, 1));
    const range = { gte: start, lt: end };

    const [total, cancelled, completed, grouped] = await Promise.all([
      prisma.booking.count({ where: { startAt: range } }),
      prisma.booking.count({
        where: {
          startAt: range,
          status: { in: ["CANCELLED_BY_CLIENT", "CANCELLED_BY_ADMIN"] },
        },
      }),
      prisma.booking.count({
        where: { startAt: range, status: "COMPLETED" },
      }),
      prisma.booking.groupBy({
        by: ["masterId"],
        where: { startAt: range, status: { in: ["CONFIRMED", "COMPLETED"] } },
        _count: { _all: true },
      }),
    ]);

    const masters = await prisma.master.findMany({
      where: { id: { in: grouped.map((row) => row.masterId) } },
      select: { id: true, name: true },
    });
    const names = new Map(masters.map((master) => [master.id, master.name]));

    return NextResponse.json({
      from,
      to,
      total,
      cancelled,
      completed,
      byMaster: grouped
        .map((row) => ({
          masterId: row.masterId,
          name: names.get(row.masterId) ?? "Мастер",
          count: row._count._all,
        }))
        .sort((a, b) => b.count - a.count),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
