import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, errorResponse } from "@/lib/errors";
import { requireClient } from "@/lib/auth";
import { createBooking, toBookingDto } from "@/lib/booking-service";

const schema = z.object({
  serviceId: z.string().min(1),
  masterId: z.string().min(1),
  startAt: z.string().min(1),
  clientName: z.string().min(1),
  clientPhone: z.string().min(1),
  bonusUsed: z.number().int().min(0).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const client = await requireClient(req);
    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "VALIDATION",
        parsed.error.issues[0]?.message || "Проверьте данные",
      );
    }

    const booking = await createBooking(client, parsed.data);

    return NextResponse.json(
      { booking: toBookingDto(booking) },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
