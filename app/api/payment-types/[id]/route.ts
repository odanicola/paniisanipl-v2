import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { requireAdministrator } from "@/lib/auth";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const user = await requireAdministrator();

  if (!user) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const body = await request.json();

    const name = String(body.name ?? "").trim();

    if (!name) {
      return NextResponse.json({ error: "Name is required." }, { status: 400 });
    }

    const existing = await prisma.paymentType.findUnique({
      where: {
        id,
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Payment type not found." },
        { status: 404 },
      );
    }

    const duplicate = await prisma.paymentType.findFirst({
      where: {
        name,
        NOT: {
          id,
        },
      },
    });

    if (duplicate) {
      return NextResponse.json(
        { error: "Payment type already exists." },
        { status: 409 },
      );
    }

    const paymentType = await prisma.paymentType.update({
      where: {
        id,
      },
      data: {
        name,
      },
    });

    return NextResponse.json({
      paymentType,
    });
  } catch (error) {
    console.error("Update payment type error:", error);

    return NextResponse.json(
      { error: "Unable to update payment type." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const user = await requireAdministrator();

  if (!user) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const existing = await prisma.paymentType.findUnique({
      where: {
        id,
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Payment type not found." },
        { status: 404 },
      );
    }

    await prisma.paymentType.delete({
      where: {
        id,
      },
    });

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error("Delete payment type error:", error);

    return NextResponse.json(
      {
        error:
          "Unable to delete payment type. It may already be used by a transaction.",
      },
      { status: 409 },
    );
  }
}
