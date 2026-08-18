import { NextResponse } from "next/server";

import { requireRole } from "@/lib/auth";

export async function GET() {
  try {
    const user = await requireRole("officer", "administrator");

    return NextResponse.json({
      authorized: true,
      message: "Officer access granted.",
      role: user.role,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json(
        {
          error: "Unauthorized",
        },
        {
          status: 401,
        },
      );
    }

    if (error instanceof Error && error.message === "FORBIDDEN") {
      return NextResponse.json(
        {
          error: "Forbidden",
        },
        {
          status: 403,
        },
      );
    }

    console.error("Officer auth test error:", error);

    return NextResponse.json(
      {
        error: "Internal server error",
      },
      {
        status: 500,
      },
    );
  }
}
