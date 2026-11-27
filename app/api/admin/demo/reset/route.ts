import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, errorResponse } from "@/lib/errors";
import { requireAdmin } from "@/lib/auth";
import { seedDemoData } from "@/lib/seed";

export async function POST() {
  try {
    await requireAdmin();
    if (process.env.DEMO_MODE !== "true") {
      throw new ApiError(403, "FORBIDDEN", "Сброс доступен только в демо-режиме");
    }

    const summary = await seedDemoData(prisma);
    return NextResponse.json({ ok: true, summary });
  } catch (error) {
    return errorResponse(error);
  }
}
