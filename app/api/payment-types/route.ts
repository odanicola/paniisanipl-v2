import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireAdministrator } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const paymentTypes = await prisma.paymentType.findMany({
    orderBy: {
      name: "asc",
    },
  });

  return NextResponse.json({
    paymentTypes,
  });
}

export async function POST(request: Request) {
  const user = await requireAdministrator();

  if (!user) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  try {
    const body = await request.json();

    const name = String(body.name ?? "").trim();

    if (!name) {
      return NextResponse.json({ error: "Name is required." }, { status: 400 });
    }

    const existing = await prisma.paymentType.findUnique({
      where: {
        name,
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Payment type already exists." },
        { status: 409 },
      );
    }

    const paymentType = await prisma.paymentType.create({
      data: {
        name,
      },
    });

    return NextResponse.json({ paymentType }, { status: 201 });
  } catch (error) {
    console.error("Create payment type error:", error);

    return NextResponse.json(
      { error: "Unable to create payment type." },
      { status: 500 },
    );
  }
}
