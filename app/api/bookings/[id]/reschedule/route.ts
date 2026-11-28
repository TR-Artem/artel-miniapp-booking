import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, errorResponse } from "@/lib/errors";
import { requireClient } from "@/lib/auth";
import { rescheduleBooking, toBookingDto } from "@/lib/booking-service";

const schema = z.object({ startAt: z.string().min(1) });

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const client = await requireClient(req);
    const { id } = await params;
    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(400, "VALIDATION", "Выберите новое время");
    }

    const booking = await rescheduleBooking(id, parsed.data.startAt, {
      type: "CLIENT",
      clientId: client.id,
    });

    return NextResponse.json({ booking: toBookingDto(booking) });
  } catch (error) {
    return errorResponse(error);
  }
}
