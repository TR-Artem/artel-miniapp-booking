import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/errors";
import { requireAdmin } from "@/lib/auth";
import { cancelBooking, toBookingDto } from "@/lib/booking-service";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const booking = await cancelBooking(id, { type: "ADMIN" });
    return NextResponse.json({ booking: toBookingDto(booking) });
  } catch (error) {
    return errorResponse(error);
  }
}
