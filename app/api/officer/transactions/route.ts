import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        {
          error: "Unauthorized.",
        },
        {
          status: 401,
        },
      );
    }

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

    const { searchParams } = new URL(request.url);

    const status = searchParams.get("status");
    const search = searchParams.get("search")?.trim() ?? "";

    const pageParam = Number(searchParams.get("page") ?? "1");

    const limitParam = Number(searchParams.get("limit") ?? "10");

    const page =
      Number.isFinite(pageParam) && pageParam > 0 ? Math.floor(pageParam) : 1;

    const limit =
      Number.isFinite(limitParam) && limitParam > 0 && limitParam <= 100
        ? Math.floor(limitParam)
        : 10;

    const allowedStatuses = ["pending", "approved", "rejected"] as const;

    const where: {
      status?: (typeof allowedStatuses)[number];
      user?: {
        OR: Array<{
          fullName?: {
            contains: string;
          };
          email?: {
            contains: string;
          };
          houseNumber?: {
            contains: string;
          };
        }>;
      };
    } = {};

    if (
      status &&
      allowedStatuses.includes(status as (typeof allowedStatuses)[number])
    ) {
      where.status = status as (typeof allowedStatuses)[number];
    }

    if (search) {
      where.user = {
        OR: [
          {
            fullName: {
              contains: search,
            },
          },
          {
            email: {
              contains: search,
            },
          },
          {
            houseNumber: {
              contains: search,
            },
          },
        ],
      };
    }

    const skip = (page - 1) * limit;

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,

        orderBy: {
          createdAt: "desc",
        },

        skip,

        take: limit,

        select: {
          id: true,
          amount: true,
          transferDate: true,
          status: true,
          rejectionReason: true,
          createdAt: true,

          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              houseNumber: true,
            },
          },

          paymentTypes: {
            select: {
              paymentType: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      }),

      prisma.transaction.count({
        where,
      }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return NextResponse.json({
      success: true,

      transactions,

      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (error) {
    console.error("Officer transactions error:", error);

    return NextResponse.json(
      {
        error: "Unable to load transactions.",
      },
      {
        status: 500,
      },
    );
  }
}
