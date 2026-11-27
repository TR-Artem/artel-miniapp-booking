import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/errors";
import { requireAdmin } from "@/lib/auth";
import { completeBooking, toBookingDto } from "@/lib/booking-service";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const { booking, bonusEarned } = await completeBooking(id);
    return NextResponse.json({
      booking: toBookingDto(booking),
      bonusEarned,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
