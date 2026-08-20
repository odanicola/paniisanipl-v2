import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export async function GET() {
  try {
    const user = await requireRole("officer", "administrator");

    const transactions = await prisma.transaction.findMany({
      where: {
        status: "pending",
      },

      orderBy: {
        createdAt: "asc",
      },

      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            houseNumber: true,
          },
        },

        paymentTypes: {
          include: {
            paymentType: true,
          },
        },
      },
    });

    return NextResponse.json({
      transactions,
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

    if (error instanceof Error && error.message === "FORBIDDEN") {
      return NextResponse.json(
        {
          error: "Forbidden.",
        },
        {
          status: 403,
        },
      );
    }

    console.error("Get officer transactions error:", error);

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
