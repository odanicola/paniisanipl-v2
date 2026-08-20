import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { uploadReceipt } from "@/lib/minio";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png"];

export async function GET() {
  try {
    const user = await requireAuth();

    const transactions = await prisma.transaction.findMany({
      where: {
        userId: user.id,
      },
      orderBy: {
        createdAt: "desc",
      },
      include: {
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

    console.error("Get transactions error:", error);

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

export async function POST(request: Request) {
  try {
    const user = await requireAuth();

    const formData = await request.formData();

    const amountValue = formData.get("amount");
    const transferDateValue = formData.get("transferDate");

    const paymentTypeIdsValue = formData.get("paymentTypeIds");

    const receipt = formData.get("receipt");

    if (
      typeof amountValue !== "string" ||
      typeof transferDateValue !== "string" ||
      typeof paymentTypeIdsValue !== "string" ||
      !(receipt instanceof File)
    ) {
      return NextResponse.json(
        {
          error:
            "Amount, transfer date, payment types, and receipt are required.",
        },
        {
          status: 400,
        },
      );
    }

    /*
     * Parse amount
     */
    const amount = Number(amountValue);

    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        {
          error: "Invalid amount.",
        },
        {
          status: 400,
        },
      );
    }

    /*
     * Parse transfer date
     */
    const transferDate = new Date(transferDateValue);

    if (Number.isNaN(transferDate.getTime())) {
      return NextResponse.json(
        {
          error: "Invalid transfer date.",
        },
        {
          status: 400,
        },
      );
    }

    /*
     * Parse payment type IDs
     */
    let paymentTypeIds: string[];

    try {
      paymentTypeIds = JSON.parse(paymentTypeIdsValue);
    } catch {
      return NextResponse.json(
        {
          error: "Invalid payment type IDs.",
        },
        {
          status: 400,
        },
      );
    }

    if (!Array.isArray(paymentTypeIds) || paymentTypeIds.length === 0) {
      return NextResponse.json(
        {
          error: "At least one payment type is required.",
        },
        {
          status: 400,
        },
      );
    }

    /*
     * Validate payment type IDs.
     */
    const paymentTypes = await prisma.paymentType.findMany({
      where: {
        id: {
          in: paymentTypeIds,
        },
      },
      select: {
        id: true,
      },
    });

    if (paymentTypes.length !== paymentTypeIds.length) {
      return NextResponse.json(
        {
          error: "One or more payment types are invalid.",
        },
        {
          status: 400,
        },
      );
    }

    /*
     * Validate receipt.
     */
    if (receipt.size === 0) {
      return NextResponse.json(
        {
          error: "Receipt file cannot be empty.",
        },
        {
          status: 400,
        },
      );
    }

    if (receipt.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          error: "Receipt file must not exceed 5 MB.",
        },
        {
          status: 400,
        },
      );
    }

    if (!ALLOWED_MIME_TYPES.includes(receipt.type)) {
      return NextResponse.json(
        {
          error: "Only JPG and PNG files are supported.",
        },
        {
          status: 400,
        },
      );
    }

    /*
     * Generate object key.
     */
    const extension = receipt.type === "image/png" ? "png" : "jpg";

    const objectKey = `receipts/${user.id}/${crypto.randomUUID()}.${extension}`;

    /*
     * Convert File → Buffer.
     */
    const buffer = Buffer.from(await receipt.arrayBuffer());

    /*
     * Upload to MinIO.
     */
    await uploadReceipt(objectKey, buffer, receipt.type);

    /*
     * Create transaction.
     */
    const transaction = await prisma.transaction.create({
      data: {
        userId: user.id,

        amount,

        transferDate,

        receiptObjectKey: objectKey,

        receiptOriginalName: receipt.name,

        receiptMimeType: receipt.type,

        receiptSize: receipt.size,

        status: "pending",

        paymentTypes: {
          create: paymentTypeIds.map((paymentTypeId) => ({
            paymentTypeId,
          })),
        },
      },

      include: {
        paymentTypes: {
          include: {
            paymentType: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        success: true,
        transaction,
      },
      {
        status: 201,
      },
    );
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

    console.error("Create transaction error:", error);

    return NextResponse.json(
      {
        error: "Unable to create transaction.",
      },
      {
        status: 500,
      },
    );
  }
}
