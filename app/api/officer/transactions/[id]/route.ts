import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(request: Request, context: RouteContext) {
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

    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        {
          error: "Transaction ID is required.",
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

      select: {
        id: true,
        amount: true,
        transferDate: true,
        status: true,

        receiptObjectKey: true,
        receiptOriginalName: true,
        receiptMimeType: true,
        receiptSize: true,

        rejectionReason: true,

        approvedAt: true,
        rejectedAt: true,

        createdAt: true,
        updatedAt: true,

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

        auditLogs: {
          orderBy: {
            createdAt: "desc",
          },

          select: {
            id: true,
            action: true,
            previousStatus: true,
            newStatus: true,
            reason: true,
            createdAt: true,

            actor: {
              select: {
                fullName: true,
                role: true,
              },
            },
          },
        },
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

    return NextResponse.json({
      success: true,
      transaction,
    });
  } catch (error) {
    console.error("Officer transaction detail error:", error);

    return NextResponse.json(
      {
        error: "Unable to load transaction.",
      },
      {
        status: 500,
      },
    );
  }
}
