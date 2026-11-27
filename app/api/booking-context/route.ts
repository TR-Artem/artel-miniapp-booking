import { NextRequest, NextResponse } from "next/server";
import { ApiError, errorResponse } from "@/lib/errors";
import { requireClient } from "@/lib/auth";
import { getBookingContext } from "@/lib/booking-service";

export async function GET(req: NextRequest) {
  try {
    const client = await requireClient(req);
    const serviceId = req.nextUrl.searchParams.get("serviceId");
    const masterId = req.nextUrl.searchParams.get("masterId");
    const startAt = req.nextUrl.searchParams.get("startAt");

    if (!serviceId || !masterId || !startAt) {
      throw new ApiError(400, "VALIDATION", "Нужны serviceId, masterId и startAt");
    }

    const context = await getBookingContext({
      client,
      serviceId,
      masterId,
      startAt,
    });

    return NextResponse.json(context);
  } catch (error) {
    return errorResponse(error);
  }
}
