import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/errors";
import { requireClient } from "@/lib/auth";
import { cancelBooking, toBookingDto } from "@/lib/booking-service";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const client = await requireClient(req);
    const { id } = await params;
    const booking = await cancelBooking(id, { type: "CLIENT", clientId: client.id });
    return NextResponse.json({ booking: toBookingDto(booking) });
  } catch (error) {
    return errorResponse(error);
  }
}
