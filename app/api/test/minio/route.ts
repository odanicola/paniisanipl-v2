import { NextResponse } from "next/server";

import { checkMinioConnection } from "@/lib/minio";

export async function GET() {
  try {
    await checkMinioConnection();

    return NextResponse.json({
      connected: true,
    });
  } catch (error) {
    console.error("MinIO connection error:", error);

    return NextResponse.json(
      {
        connected: false,
        error: "Unable to connect to MinIO.",
      },
      {
        status: 500,
      },
    );
  }
}
