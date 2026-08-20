import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { getReceipt } from "@/lib/minio";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    await requireRole("officer", "administrator");

    const { id } = await context.params;

    const transaction = await prisma.transaction.findUnique({
      where: {
        id,
      },

      select: {
        receiptObjectKey: true,
        receiptMimeType: true,
        receiptOriginalName: true,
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

    const object = await getReceipt(transaction.receiptObjectKey);

    if (!object.Body) {
      return NextResponse.json(
        {
          error: "Receipt file not found.",
        },
        {
          status: 404,
        },
      );
    }

    const bytes = await object.Body.transformToByteArray();

    return new NextResponse(Buffer.from(bytes), {
      status: 200,

      headers: {
        "Content-Type": transaction.receiptMimeType,

        "Content-Disposition": `inline; filename="${encodeURIComponent(
          transaction.receiptOriginalName,
        )}"`,

        "Cache-Control": "private, no-store",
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

    console.error("Get receipt error:", error);

    return NextResponse.json(
      {
        error: "Unable to load receipt.",
      },
      {
        status: 500,
      },
    );
  }
}
