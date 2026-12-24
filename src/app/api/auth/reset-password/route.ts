import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { hashPassword, hashToken, revokeAllUserSessions } from "@/lib/auth";
import { resetPasswordSchema } from "@/lib/validation";
import { createNotification } from "@/lib/notifications";
import { handleApiError } from "@/lib/api-utils";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { token, password } = resetPasswordSchema.parse(body);

    const tokenHash = hashToken(token);
    const record = await prisma.verificationRecord.findUnique({ where: { tokenHash } });

    if (!record || record.type !== "PASSWORD_RESET" || record.status !== "PENDING") {
      return NextResponse.json(
        { error: "This password reset link is invalid or has already been used." },
        { status: 400 }
      );
    }

    if (record.expiresAt < new Date()) {
      await prisma.verificationRecord.update({
        where: { id: record.id },
        data: { status: "EXPIRED" },
      });
      return NextResponse.json(
        { error: "This reset link has expired. Please request a new one." },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(password);
    await prisma.$transaction([
      prisma.verificationRecord.update({
        where: { id: record.id },
        data: { status: "VERIFIED", verifiedAt: new Date() },
      }),
      prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      }),
    ]);

    await revokeAllUserSessions(record.userId);
    await createNotification({
      userId: record.userId,
      type: "SECURITY",
      title: "Password updated",
      body: "Your password was reset and all previous sessions were signed out.",
      link: "/settings",
    });

    return NextResponse.json({
      ok: true,
      message: "Password updated successfully. You can now sign in.",
    });
  } catch (err) {
    return handleApiError(err);
  }
}
