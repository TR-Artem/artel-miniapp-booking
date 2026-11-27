import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, errorResponse } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const serviceId = req.nextUrl.searchParams.get("serviceId");
    if (!serviceId) {
      throw new ApiError(400, "VALIDATION", "Не указана услуга");
    }

    const service = await prisma.service.findUnique({ where: { id: serviceId } });
    if (!service || !service.isActive) {
      throw new ApiError(404, "NOT_FOUND", "Услуга не найдена");
    }

    const links = await prisma.masterService.findMany({
      where: { serviceId, master: { isActive: true } },
      include: { master: { include: { salon: true } } },
      orderBy: { master: { name: "asc" } },
    });

    return NextResponse.json({
      service,
      masters: links.map((link) => ({
        id: link.master.id,
        name: link.master.name,
        specialization: link.master.specialization,
        photoUrl: link.master.photoUrl,
        salon: {
          id: link.master.salon.id,
          name: link.master.salon.name,
          address: link.master.salon.address,
        },
      })),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
