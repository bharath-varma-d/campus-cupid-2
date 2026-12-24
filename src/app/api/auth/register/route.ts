import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import {
  attachSessionCookie,
  createSession,
  generateSecureToken,
  getClientIp,
  hashPassword,
  hashToken,
} from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validation";
import { calculateAge, sanitizeText } from "@/lib/utils";
import { buildEmailTemplate, sendEmail } from "@/lib/email";
import { handleApiError } from "@/lib/api-utils";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = await checkRateLimit(`register:${ip}`, 10, 60 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again later." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = registerSchema.parse(body);

    const age = calculateAge(parsed.dateOfBirth);
    if (age < 18) {
      return NextResponse.json(
        { error: "Campus Cupid is strictly for adults aged 18 and older." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email: parsed.email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.password);
    const isEduEmail = /\.edu(\.|$)|\.ac\.[a-z]{2}$/i.test(parsed.email);

    const user = await prisma.user.create({
      data: {
        email: parsed.email,
        passwordHash,
        dateOfBirth: new Date(parsed.dateOfBirth),
        role: "USER",
        status: "ACTIVE",
        campusVerified: false,
        emailVerified: false,
        profile: {
          create: {
            fullName: sanitizeText(parsed.fullName),
            age,
            university: sanitizeText(parsed.university),
            course: "Undeclared",
            department: "General Studies",
            yearOfStudy: "Freshman (1st Year)",
            location: "Campus Area",
            city: "",
            bio: "",
            isOnboarded: false,
            discoverable: true,
            datingEnabled: true,
            friendshipEnabled: true,
          },
        },
        preferences: {
          create: {
            minAge: 18,
            maxAge: Math.min(40, age + 8),
            maxDistanceKm: 50,
          },
        },
      },
      include: { profile: true },
    });

    // Generate email verification token
    const rawVerifyToken = generateSecureToken(32);
    await prisma.verificationRecord.create({
      data: {
        userId: user.id,
        type: isEduEmail ? "CAMPUS_EMAIL" : "EMAIL_VERIFY",
        tokenHash: hashToken(rawVerifyToken),
        identifier: user.email,
        status: "PENDING",
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const verifyUrl = `${appUrl}/verify-email?token=${rawVerifyToken}`;

    const emailRes = await sendEmail({
      to: user.email,
      subject: "Verify your Campus Cupid account",
      text: `Welcome to Campus Cupid, ${user.profile?.fullName}! Verify your email here: ${verifyUrl}`,
      html: buildEmailTemplate(
        "Welcome to Campus Cupid",
        `Hi ${sanitizeText(parsed.fullName)}, confirm your email address to unlock verified student status and start connecting on campus.`,
        "Verify My Email",
        verifyUrl
      ),
    });

    await prisma.notification.create({
      data: {
        userId: user.id,
        type: "SECURITY",
        title: "Welcome to Campus Cupid!",
        body: isEduEmail
          ? "Verify your university email to receive your Campus Verified badge."
          : "Verify your email address to secure your account.",
        link: "/settings",
      },
    });

    const { token, expiresAt } = await createSession(
      { id: user.id, role: user.role, email: user.email },
      { userAgent: request.headers.get("user-agent"), ipAddress: ip }
    );

    const response = NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          emailVerified: user.emailVerified,
          campusVerified: user.campusVerified,
          isOnboarded: user.profile?.isOnboarded ?? false,
          fullName: user.profile?.fullName ?? "",
        },
        verificationSent: emailRes.sent,
        ...(process.env.NODE_ENV !== "production" && !emailRes.sent
          ? { devVerificationUrl: verifyUrl }
          : {}),
      },
      { status: 201 }
    );

    attachSessionCookie(response, token, expiresAt);
    return response;
  } catch (err) {
    return handleApiError(err);
  }
}
