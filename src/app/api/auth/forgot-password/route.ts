import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { generateSecureToken, getClientIp, hashToken } from "@/lib/auth";
import { forgotPasswordSchema } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";
import { buildEmailTemplate, sendEmail } from "@/lib/email";
import { handleApiError } from "@/lib/api-utils";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const body = await request.json();
    const { email } = forgotPasswordSchema.parse(body);

    const rl = await checkRateLimit(`forgot:${ip}:${email}`, 5, 60 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many reset requests. Please try again later." },
        { status: 429 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    let devResetUrl: string | undefined;

    if (user && user.status !== "DELETED") {
      await prisma.verificationRecord.updateMany({
        where: { userId: user.id, type: "PASSWORD_RESET", status: "PENDING" },
        data: { status: "REVOKED" },
      });

      const rawToken = generateSecureToken(32);
      await prisma.verificationRecord.create({
        data: {
          userId: user.id,
          type: "PASSWORD_RESET",
          tokenHash: hashToken(rawToken),
          identifier: user.email,
          status: "PENDING",
          expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
        },
      });

      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      const resetUrl = `${appUrl}/reset-password?token=${rawToken}`;
      const res = await sendEmail({
        to: user.email,
        subject: "Reset your Campus Cupid password",
        text: `Reset your password (link expires in 1 hour): ${resetUrl}`,
        html: buildEmailTemplate(
          "Reset Your Password",
          "We received a request to reset your Campus Cupid password. This link expires in 1 hour. If you didn't request it, you can safely ignore this email.",
          "Reset Password",
          resetUrl
        ),
      });

      if (process.env.NODE_ENV !== "production" && !res.sent) {
        devResetUrl = resetUrl;
      }
    }

    // Always return generic success message to prevent email enumeration
    return NextResponse.json({
      ok: true,
      message:
        "If an account exists for that email, we've sent password reset instructions.",
      ...(devResetUrl ? { devResetUrl } : {}),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
