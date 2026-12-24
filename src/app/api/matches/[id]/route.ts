import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    const { id } = await context.params;

    const match = await prisma.match.findUnique({ where: { id } });
    if (!match || (match.userAId !== session.userId && match.userBId !== session.userId)) {
      return NextResponse.json({ error: "Match not found" }, { status: 404 });
    }

    await prisma.match.update({
      where: { id: match.id },
      data: {
        status: "UNMATCHED",
        unmatchedById: session.userId,
        unmatchedAt: new Date(),
      },
    });

    return NextResponse.json({ ok: true, message: "Unmatched successfully." });
  } catch (err) {
    return handleApiError(err);
  }
}
