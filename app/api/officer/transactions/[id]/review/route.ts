import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function POST(request: Request, context: RouteContext) {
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

    const body = await request.json();

    const action = body.action;

    if (action !== "approved" && action !== "rejected") {
      return NextResponse.json(
        {
          error: "Action must be approved or rejected.",
        },
        {
          status: 400,
        },
      );
    }

    const reason = typeof body.reason === "string" ? body.reason.trim() : "";

    if (action === "rejected" && !reason) {
      return NextResponse.json(
        {
          error: "Rejection reason is required.",
        },
        {
          status: 400,
        },
      );
    }

    if (action === "rejected" && reason.length > 1000) {
      return NextResponse.json(
        {
          error: "Rejection reason must not exceed 1000 characters.",
        },
        {
          status: 400,
        },
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const transaction = await tx.transaction.findUnique({
        where: {
          id,
        },
        select: {
          id: true,
          status: true,
        },
      });

      if (!transaction) {
        throw new ReviewError("TRANSACTION_NOT_FOUND");
      }

      /*
       * Only pending transactions can be
       * reviewed.
       */
      if (transaction.status !== "pending") {
        throw new ReviewError("TRANSACTION_ALREADY_PROCESSED");
      }

      const now = new Date();

      const updatedTransaction = await tx.transaction.update({
        where: {
          id,
        },

        data:
          action === "approved"
            ? {
                status: "approved",

                approvedBy: user.id,

                approvedAt: now,

                rejectedBy: null,

                rejectedAt: null,

                rejectionReason: null,
              }
            : {
                status: "rejected",

                rejectedBy: user.id,

                rejectedAt: now,

                rejectionReason: reason,

                approvedBy: null,

                approvedAt: null,
              },
      });

      await tx.transactionAuditLog.create({
        data: {
          transactionId: id,

          actorId: user.id,

          action: action === "approved" ? "approved" : "rejected",

          previousStatus: "pending",

          newStatus: action === "approved" ? "approved" : "rejected",

          reason: action === "rejected" ? reason : null,
        },
      });

      return updatedTransaction;
    });

    return NextResponse.json({
      success: true,
      transaction: result,
    });
  } catch (error) {
    if (error instanceof ReviewError) {
      if (error.code === "TRANSACTION_NOT_FOUND") {
        return NextResponse.json(
          {
            error: "Transaction not found.",
          },
          {
            status: 404,
          },
        );
      }

      if (error.code === "TRANSACTION_ALREADY_PROCESSED") {
        return NextResponse.json(
          {
            error: "This transaction has already been processed.",
          },
          {
            status: 409,
          },
        );
      }
    }

    console.error("Review transaction error:", error);

    return NextResponse.json(
      {
        error: "Unable to process transaction.",
      },
      {
        status: 500,
      },
    );
  }
}

class ReviewError extends Error {
  code: string;

  constructor(code: string) {
    super(code);
    this.code = code;
  }
}
