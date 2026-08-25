import { NextResponse } from "next/server";

import { requireAuth } from "@/lib/auth";
import { getReceipt } from "@/lib/minio";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{
    objectKey: string[];
  }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireAuth();

    const { objectKey: objectKeyParts } = await context.params;

    if (!objectKeyParts || objectKeyParts.length === 0) {
      return NextResponse.json(
        {
          error: "Receipt object key is required.",
        },
        {
          status: 400,
        },
      );
    }

    const objectKey = objectKeyParts.join("/");

    /*
     * Find the transaction that owns this receipt.
     */
    const transaction = await prisma.transaction.findFirst({
      where: {
        receiptObjectKey: objectKey,
        userId: user.id,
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
          error: "Receipt not found.",
        },
        {
          status: 404,
        },
      );
    }

    /*
     * Get receipt from MinIO.
     */
    const receipt = await getReceipt(objectKey);

    if (!receipt.Body) {
      return NextResponse.json(
        {
          error: "Receipt file is empty.",
        },
        {
          status: 404,
        },
      );
    }

    /*
     * Convert AWS SDK response body to bytes.
     */
    const bytes = await receipt.Body.transformToByteArray();

    const buffer = Buffer.from(bytes);

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          transaction.receiptMimeType || "application/octet-stream",

        "Content-Length": String(buffer.length),

        "Content-Disposition": `inline; filename="${encodeURIComponent(
          transaction.receiptOriginalName,
        )}"`,

        "Cache-Control": "private, max-age=300",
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
