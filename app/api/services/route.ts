import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const salonId = req.nextUrl.searchParams.get("salonId");

    const [salons, services] = await Promise.all([
      prisma.salon.findMany({ orderBy: { name: "asc" } }),
      prisma.service.findMany({
        where: {
          isActive: true,
          ...(salonId ? { salonId } : {}),
        },
        orderBy: [{ category: "asc" }, { name: "asc" }],
      }),
    ]);

    return NextResponse.json({ salons, services });
  } catch (error) {
    return errorResponse(error);
  }
}
