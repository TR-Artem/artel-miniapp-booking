import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/errors";
import { requireClient } from "@/lib/auth";
import { bookingInclude, toBookingDto } from "@/lib/booking-service";

export async function GET(req: NextRequest) {
  try {
    const client = await requireClient(req);

    const bookings = await prisma.booking.findMany({
      where: { clientId: client.id },
      include: bookingInclude,
      orderBy: { startAt: "desc" },
    });

    return NextResponse.json({
      bookings: bookings.map(toBookingDto),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
