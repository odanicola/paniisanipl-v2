import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const user = await requireRole("officer", "administrator");

    const { id } = await context.params;

    const body = await request.json();

    const reason = String(body.reason ?? "").trim();

    if (!reason) {
      return NextResponse.json(
        {
          error: "Rejection reason is required.",
        },
        {
          status: 400,
        },
      );
    }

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
          error: "Only pending transactions can be rejected.",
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
        status: "rejected",

        rejectedBy: user.id,

        rejectedAt: new Date(),

        rejectionReason: reason,

        approvedBy: null,

        approvedAt: null,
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

    console.error("Reject transaction error:", error);

    return NextResponse.json(
      {
        error: "Unable to reject transaction.",
      },
      {
        status: 500,
      },
    );
  }
}
