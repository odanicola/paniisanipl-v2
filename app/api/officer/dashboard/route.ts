import { NextResponse } from "next/server";

import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await requireAuth();

    if (user.role !== "officer" && user.role !== "administrator") {
      return NextResponse.json(
        {
          error: "Forbidden.",
        },
        {
          status: 403,
        },
      );
    }

    const statistics = await prisma.transaction.groupBy({
      by: ["status"],
      _count: {
        _all: true,
      },
    });

    const counts = {
      pending: 0,
      approved: 0,
      rejected: 0,
    };

    for (const item of statistics) {
      counts[item.status] = item._count._all;
    }

    const total = counts.pending + counts.approved + counts.rejected;

    const processed = counts.approved + counts.rejected;

    const approvalRate =
      processed > 0 ? Math.round((counts.approved / processed) * 100) : 0;

    const rejectionRate =
      processed > 0 ? Math.round((counts.rejected / processed) * 100) : 0;

    const pendingRate =
      total > 0 ? Math.round((counts.pending / total) * 100) : 0;

    /*
     * Transaction trend
     *
     * Get transactions from the last 7 days.
     */
    const now = new Date();

    const startDate = new Date(now);

    startDate.setHours(0, 0, 0, 0);
    startDate.setDate(startDate.getDate() - 6);

    const transactions = await prisma.transaction.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: now,
        },
      },
      select: {
        createdAt: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    /*
     * Create an entry for every day.
     *
     * This is important because days with zero
     * transactions should still appear in the chart.
     */
    const trendMap = new Map<string, number>();

    for (let i = 0; i < 7; i++) {
      const date = new Date(startDate);

      date.setDate(startDate.getDate() + i);

      const key = formatDateKey(date);

      trendMap.set(key, 0);
    }

    for (const transaction of transactions) {
      const key = formatDateKey(transaction.createdAt);

      if (trendMap.has(key)) {
        trendMap.set(key, (trendMap.get(key) ?? 0) + 1);
      }
    }

    const trend = Array.from(trendMap.entries()).map(([date, count]) => ({
      date,
      count,
    }));

    return NextResponse.json({
      success: true,

      statistics: {
        pending: counts.pending,
        approved: counts.approved,
        rejected: counts.rejected,
        total,

        processed,

        approvalRate,
        rejectionRate,
        pendingRate,

        trend,
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json(
        {
          error: "Unauthorized.",
        },
        {
          status: 401,
        },
      );
    }

    console.error("Officer dashboard error:", error);

    return NextResponse.json(
      {
        error: "Unable to load dashboard statistics.",
      },
      {
        status: 500,
      },
    );
  }
}

function formatDateKey(date: Date): string {
  const year = date.getFullYear();

  const month = String(date.getMonth() + 1).padStart(2, "0");

  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}
