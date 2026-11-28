import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, errorResponse } from "@/lib/errors";
import { requireClient } from "@/lib/auth";
import { bookingInclude } from "@/lib/booking-service";

function icsDate(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function icsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const client = await requireClient(req);
    const { id } = await params;

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: bookingInclude,
    });

    if (!booking) {
      throw new ApiError(404, "NOT_FOUND", "Запись не найдена");
    }
    if (booking.clientId !== client.id) {
      throw new ApiError(403, "FORBIDDEN", "Это чужая запись");
    }
    if (booking.status.startsWith("CANCELLED")) {
      throw new ApiError(409, "INVALID_STATUS", "Запись отменена");
    }

    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Artel//Astra Booking//RU",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:${booking.id}@astra.demo`,
      `DTSTAMP:${icsDate(new Date())}`,
      `DTSTART:${icsDate(booking.startAt)}`,
      `DTEND:${icsDate(booking.endAt)}`,
      `SUMMARY:${icsText(`${booking.service.name} — Астра`)}`,
      `LOCATION:${icsText(`${booking.master.salon.name}, ${booking.master.salon.address}`)}`,
      `DESCRIPTION:${icsText(
        `Мастер: ${booking.master.name}. Услуга: ${booking.service.name}. Телефон салона: +7 495 000-00-00`,
      )}`,
      "STATUS:CONFIRMED",
      "BEGIN:VALARM",
      "TRIGGER:-PT24H",
      "ACTION:DISPLAY",
      "DESCRIPTION:Напоминание о визите в салон «Астра»",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ];

    return new NextResponse(`${lines.join("\r\n")}\r\n`, {
      headers: {
        "content-type": "text/calendar; charset=utf-8",
        "content-disposition": `attachment; filename="astra-${booking.id}.ics"`,
        "cache-control": "no-store",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
