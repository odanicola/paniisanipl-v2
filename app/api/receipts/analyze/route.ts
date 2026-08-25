import { NextResponse } from "next/server";

import { requireAuth } from "@/lib/auth";
import { gemini } from "@/lib/gemini";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png"];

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
     * Convert image to base64.
     */
    const buffer = Buffer.from(await receipt.arrayBuffer());

    const base64Image = buffer.toString("base64");

    /*
     * Prompt for receipt extraction.
     */
    const prompt = `
Analyze this Indonesian bank transfer receipt.

Extract the following information:

- amount
- transferDate
- transferTime
- bankName
- senderName
- recipientName
- referenceNumber

Important rules:

1. Only extract information that is actually visible in the receipt.
2. Never guess or invent information.
3. If a field cannot be identified confidently, return null.
4. amount must be a number without currency symbols or separators.
5. transferDate must use YYYY-MM-DD format.
6. transferTime must use HH:mm format.
7. Keep names exactly as shown on the receipt when possible.
8. referenceNumber should contain the visible transaction/reference number.
`;

    /*
     * Ask Gemini Vision to analyze the receipt.
     */
    const response = await gemini.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: prompt,
            },
            {
              inlineData: {
                mimeType: receipt.type,
                data: base64Image,
              },
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",

        responseSchema: {
          type: "object",

          properties: {
            amount: {
              type: "number",
              nullable: true,
            },

            transferDate: {
              type: "string",
              nullable: true,
            },

            transferTime: {
              type: "string",
              nullable: true,
            },

            bankName: {
              type: "string",
              nullable: true,
            },

            senderName: {
              type: "string",
              nullable: true,
            },

            recipientName: {
              type: "string",
              nullable: true,
            },

            referenceNumber: {
              type: "string",
              nullable: true,
            },
          },

          required: [
            "amount",
            "transferDate",
            "transferTime",
            "bankName",
            "senderName",
            "recipientName",
            "referenceNumber",
          ],
        },
      },
    });

    const outputText = response.text;

    if (!outputText) {
      throw new Error("Gemini returned an empty response.");
    }

    console.log("Gemini OCR output:", outputText);

    let extracted: unknown;

    try {
      extracted = JSON.parse(outputText);
    } catch (error) {
      console.error("Gemini JSON parse error:", error);
      console.error("Raw Gemini output:", outputText);

      throw new Error("Gemini returned invalid JSON.");
    }

    return NextResponse.json({
      success: true,
      extracted,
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

    console.error("Analyze receipt with Gemini error:", error);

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
