import { NextResponse } from "next/server";

import { uploadToMinio } from "@/lib/minio";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();

    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          error: "File is required.",
        },
        {
          status: 400,
        },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    const objectKey = `test/${crypto.randomUUID()}-${file.name}`;

    await uploadToMinio(
      objectKey,
      buffer,
      file.type || "application/octet-stream",
    );

    return NextResponse.json({
      uploaded: true,
      objectKey,
    });
  } catch (error) {
    console.error("MinIO upload test error:", error);

    return NextResponse.json(
      {
        error: "Unable to upload file.",
      },
      {
        status: 500,
      },
    );
  }
}
