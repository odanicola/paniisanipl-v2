import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function POST(_request: Request, context: RouteContext) {
  try {
    const user = await requireRole("officer", "administrator");

    const { id } = await context.params;

    const transaction = await prisma.transaction.findUnique({
      where: {
        id,
      },
    });

    if (!transaction) {
      return NextResponse.json(
        {
          error: "Transaction not found.",
        },
        {
          status: 404,
        },
      );
    }

    if (transaction.status !== "pending") {
      return NextResponse.json(
        {
          error: "Only pending transactions can be approved.",
        },
        {
          status: 409,
        },
      );
    }

    const updatedTransaction = await prisma.transaction.update({
      where: {
        id,
      },
      data: {
        status: "approved",
        approvedBy: user.id,
        approvedAt: new Date(),

        // Clear rejection information
        // if it somehow exists.
        rejectedBy: null,
        rejectedAt: null,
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
      success: true,
      transaction: updatedTransaction,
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

    console.error("Approve transaction error:", error);

    return NextResponse.json(
      {
        error: "Unable to approve transaction.",
      },
      {
        status: 500,
      },
    );
  }
}
