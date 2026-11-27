import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/errors";
import { requireClient } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const client = await requireClient(req);

    const [fresh, bonusHistory] = await Promise.all([
      prisma.client.findUnique({ where: { id: client.id } }),
      prisma.bonusTransaction.findMany({
        where: { clientId: client.id },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
    ]);

    return NextResponse.json({
      client: {
        firstName: fresh?.firstName ?? client.firstName,
        phone: fresh?.phone ?? client.phone,
        bonusBalance: fresh?.bonusBalance ?? client.bonusBalance,
      },
      bonusHistory: bonusHistory.map((item) => ({
        id: item.id,
        amount: item.amount,
        type: item.type,
        bookingId: item.bookingId,
        createdAt: item.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
