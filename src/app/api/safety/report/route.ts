import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { reportSchema } from "@/lib/validation";
import { sanitizeText } from "@/lib/utils";
import { handleApiError } from "@/lib/api-utils";

export async function POST(request: Request) {
  try {
    const session = await requireAuth();
    const rl = await checkRateLimit(`report:${session.userId}`, 15, 60 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many reports submitted recently. Our team is reviewing your earlier reports." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = reportSchema.parse(body);

    if (parsed.reportedUserId === session.userId) {
      return NextResponse.json({ error: "You cannot report yourself." }, { status: 400 });
    }

    const report = await prisma.report.create({
      data: {
        reporterId: session.userId,
        reportedUserId: parsed.reportedUserId,
        messageId: parsed.messageId ?? null,
        reason: parsed.reason,
        details: sanitizeText(parsed.details),
        status: "OPEN",
      },
    });

    // Notify admins in-app
    const admins = await prisma.user.findMany({
      where: { role: { in: ["ADMIN", "MODERATOR"] }, status: "ACTIVE" },
      select: { id: true },
    });
    if (admins.length > 0) {
      await prisma.notification.createMany({
        data: admins.map((a) => ({
          userId: a.id,
          actorId: session.userId,
          type: "MODERATION",
          title: `New Safety Report: ${parsed.reason.replace(/_/g, " ")}`,
          body: "A community member submitted a report awaiting moderation review.",
          link: "/admin",
        })),
      });
    }

    return NextResponse.json(
      {
        ok: true,
        reportId: report.id,
        message: "Thank you. Your report has been received by our Trust & Safety team.",
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
