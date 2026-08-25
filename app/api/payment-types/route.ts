import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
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

    const paymentTypes = await prisma.paymentType.findMany({
      orderBy: {
        name: "asc",
      },
      select: {
        id: true,
        name: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      paymentTypes,
    });
  } catch (error) {
    console.error("Get payment types error:", error);

    return NextResponse.json(
      {
        error: "Unable to load payment types.",
      },
      {
        status: 500,
      },
    );
  }
}

export async function POST(request: Request) {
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

    if (user.role !== "administrator") {
      return NextResponse.json(
        {
          error: "Forbidden.",
        },
        {
          status: 403,
        },
      );
    }

    const body = await request.json();

    const name = typeof body.name === "string" ? body.name.trim() : "";

    if (!name) {
      return NextResponse.json(
        {
          error: "Payment type name is required.",
        },
        {
          status: 400,
        },
      );
    }

    if (name.length > 100) {
      return NextResponse.json(
        {
          error: "Payment type name must not exceed 100 characters.",
        },
        {
          status: 400,
        },
      );
    }

    const existingPaymentType = await prisma.paymentType.findUnique({
      where: {
        name,
      },
    });

    if (existingPaymentType) {
      return NextResponse.json(
        {
          error: "Payment type already exists.",
        },
        {
          status: 409,
        },
      );
    }

    const paymentType = await prisma.paymentType.create({
      data: {
        name,
      },
      select: {
        id: true,
        name: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        paymentType,
      },
      {
        status: 201,
      },
    );
  } catch (error) {
    console.error("Create payment type error:", error);

    return NextResponse.json(
      {
        error: "Unable to create payment type.",
      },
      {
        status: 500,
      },
    );
  }
}
