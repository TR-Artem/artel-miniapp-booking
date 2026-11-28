import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, errorResponse } from "@/lib/errors";
import { requireClient } from "@/lib/auth";
import { createBooking, toBookingDto } from "@/lib/booking-service";
import { hitRateLimit } from "@/lib/rate-limit";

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

    if (hitRateLimit(`booking:${client.id}`, 10, 60_000)) {
      throw new ApiError(429, "RATE_LIMITED", "Слишком много запросов. Подождите минуту.");
    }

    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "VALIDATION",
        parsed.error.issues[0]?.message || "Проверьте данные",
      );
    }

    const { booking, created } = await createBooking(client, parsed.data);

    return NextResponse.json(
      { booking: toBookingDto(booking) },
      { status: created ? 201 : 200 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
