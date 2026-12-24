import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { generateSecureToken, hashToken, requireAuth } from "@/lib/auth";
import { buildEmailTemplate, sendEmail } from "@/lib/email";
import { checkRateLimit } from "@/lib/rate-limit";
import { handleApiError } from "@/lib/api-utils";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = typeof body?.token === "string" ? body.token : "";

    if (!token || token.length < 16) {
      return NextResponse.json({ error: "Invalid verification token." }, { status: 400 });
    }

    const tokenHash = hashToken(token);
    const record = await prisma.verificationRecord.findUnique({ where: { tokenHash } });

    if (!record || record.status !== "PENDING") {
      return NextResponse.json(
        { error: "This verification link is invalid or already used." },
        { status: 400 }
      );
    }

    if (record.expiresAt < new Date()) {
      await prisma.verificationRecord.update({
        where: { id: record.id },
        data: { status: "EXPIRED" },
      });
      return NextResponse.json(
        { error: "This verification link has expired. Please request a new one." },
        { status: 400 }
      );
    }

    const isCampus = record.type === "CAMPUS_EMAIL";
    await prisma.$transaction([
      prisma.verificationRecord.update({
        where: { id: record.id },
        data: { status: "VERIFIED", verifiedAt: new Date() },
      }),
      prisma.user.update({
        where: { id: record.userId },
        data: {
          emailVerified: true,
          emailVerifiedAt: new Date(),
          ...(isCampus ? { campusVerified: true } : {}),
        },
      }),
    ]);

    return NextResponse.json({
      ok: true,
      campusVerified: isCampus,
      message: isCampus
        ? "University email verified! Your Campus Verified badge is now active."
        : "Email verified successfully!",
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT() {
  // Resend verification link for signed-in user
  try {
    const session = await requireAuth();
    const rl = await checkRateLimit(`verify-resend:${session.userId}`, 3, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Please wait before requesting another verification email." },
        { status: 429 }
      );
    }

    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user) return NextResponse.json({ error: "Account not found" }, { status: 404 });
    if (user.emailVerified) {
      return NextResponse.json({ ok: true, alreadyVerified: true });
    }

    await prisma.verificationRecord.updateMany({
      where: {
        userId: user.id,
        type: { in: ["EMAIL_VERIFY", "CAMPUS_EMAIL"] },
        status: "PENDING",
      },
      data: { status: "REVOKED" },
    });

    const isEdu = /\.edu(\.|$)|\.ac\.[a-z]{2}$/i.test(user.email);
    const rawToken = generateSecureToken(32);
    await prisma.verificationRecord.create({
      data: {
        userId: user.id,
        type: isEdu ? "CAMPUS_EMAIL" : "EMAIL_VERIFY",
        tokenHash: hashToken(rawToken),
        identifier: user.email,
        status: "PENDING",
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const verifyUrl = `${appUrl}/verify-email?token=${rawToken}`;
    const res = await sendEmail({
      to: user.email,
      subject: "Verify your Campus Cupid email",
      text: `Click to verify your email: ${verifyUrl}`,
      html: buildEmailTemplate(
        "Verify Your Email",
        "Confirm your email address to keep your Campus Cupid account secure and verified.",
        "Verify Email",
        verifyUrl
      ),
    });

    return NextResponse.json({
      ok: true,
      sent: res.sent,
      ...(process.env.NODE_ENV !== "production" && !res.sent
        ? { devVerificationUrl: verifyUrl }
        : {}),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
