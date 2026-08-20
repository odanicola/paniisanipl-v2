import { NextResponse } from "next/server";

import { requireAuth } from "@/lib/auth";
import { analyzeReceipt } from "@/lib/ocr";
import { parseReceiptText } from "@/lib/receipt-parser";

export async function POST(request: Request) {
  try {
    await requireAuth();

    const formData = await request.formData();

    const receipt = formData.get("receipt");

    if (!(receipt instanceof File)) {
      return NextResponse.json(
        {
          error: "Receipt file is required.",
        },
        {
          status: 400,
        },
      );
    }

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

    const MAX_FILE_SIZE = 5 * 1024 * 1024;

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

    const allowedMimeTypes = ["image/jpeg", "image/png"];

    if (!allowedMimeTypes.includes(receipt.type)) {
      return NextResponse.json(
        {
          error: "Receipt analysis currently supports JPG and PNG files.",
        },
        {
          status: 400,
        },
      );
    }

    const result = await analyzeReceipt(receipt);
    const parsed = parseReceiptText(result.text);

    return NextResponse.json({
      success: true,
      extracted: {
        amount: parsed.amount,
        transferDate: parsed.transferDate,
      },
      rawText: result.text,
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

    console.error("Receipt analysis error:", error);

    return NextResponse.json(
      {
        error: "Unable to analyze receipt.",
      },
      {
        status: 500,
      },
    );
  }
}
