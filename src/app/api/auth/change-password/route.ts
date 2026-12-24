import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { hashPassword, requireAuth, verifyPassword } from "@/lib/auth";
import { changePasswordSchema } from "@/lib/validation";
import { createNotification } from "@/lib/notifications";
import { handleApiError } from "@/lib/api-utils";

export async function POST(request: Request) {
  try {
    const session = await requireAuth();
    const body = await request.json();
    const { currentPassword, newPassword } = changePasswordSchema.parse(body);

    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const valid = await verifyPassword(currentPassword, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
    }

    const passwordHash = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    // Revoke other active sessions while keeping current one valid
    await prisma.session.updateMany({
      where: { userId: user.id, id: { not: session.sessionId }, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    await createNotification({
      userId: user.id,
      type: "SECURITY",
      title: "Password changed",
      body: "Your Campus Cupid password was changed. Other active sessions were signed out.",
      link: "/settings",
    });

    return NextResponse.json({ ok: true, message: "Password updated successfully." });
  } catch (err) {
    return handleApiError(err);
  }
}
