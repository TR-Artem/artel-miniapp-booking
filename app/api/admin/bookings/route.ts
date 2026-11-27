import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, errorResponse } from "@/lib/errors";
import { requireAdmin } from "@/lib/auth";
import { bookingInclude, toBookingDto } from "@/lib/booking-service";
import {
  addDaysToDateString,
  localDateString,
  startOfLocalDayUtc,
} from "@/lib/time";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    const requested = req.nextUrl.searchParams.get("date");
    const date =
      requested && DATE_RE.test(requested)
        ? requested
        : localDateString(new Date());

    const start = startOfLocalDayUtc(date);
    const end = startOfLocalDayUtc(addDaysToDateString(date, 1));

    const bookings = await prisma.booking.findMany({
      where: { startAt: { gte: start, lt: end } },
      include: bookingInclude,
      orderBy: { startAt: "asc" },
    });

    const byMaster = new Map<string, { name: string; count: number }>();
    for (const booking of bookings) {
      if (booking.status === "CANCELLED_BY_CLIENT" || booking.status === "CANCELLED_BY_ADMIN") {
        continue;
      }
      const current = byMaster.get(booking.masterId);
      if (current) {
        current.count += 1;
      } else {
        byMaster.set(booking.masterId, {
          name: booking.master.name,
          count: 1,
        });
      }
    }

    return NextResponse.json({
      date,
      bookings: bookings.map(toBookingDto),
      summary: {
        total: bookings.length,
        cancelled: bookings.filter((b) => b.status.startsWith("CANCELLED")).length,
        completed: bookings.filter((b) => b.status === "COMPLETED").length,
        byMaster: [...byMaster.values()].sort((a, b) => b.count - a.count),
      },
    });
  } catch (error) {
    if (error instanceof ApiError) return errorResponse(error);
    return errorResponse(error);
  }
}
