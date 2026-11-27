import { NextRequest, NextResponse } from "next/server";
import { ApiError, errorResponse } from "@/lib/errors";
import { getAvailability } from "@/lib/availability";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const masterId = req.nextUrl.searchParams.get("masterId");
    const serviceId = req.nextUrl.searchParams.get("serviceId");

    if (!masterId || !serviceId) {
      throw new ApiError(400, "VALIDATION", "Нужны masterId и serviceId");
    }

    const availability = await getAvailability({ masterId, serviceId });
    return NextResponse.json(availability);
  } catch (error) {
    return errorResponse(error);
  }
}
