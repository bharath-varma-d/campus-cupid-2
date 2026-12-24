import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireAdmin, revokeAllUserSessions } from "@/lib/auth";
import { sanitizeText } from "@/lib/utils";
import { handleApiError } from "@/lib/api-utils";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const url = new URL(request.url);
    const status = url.searchParams.get("status");

    const reports = await prisma.report.findMany({
      where:
        status && ["OPEN", "IN_REVIEW", "RESOLVED", "DISMISSED"].includes(status)
          ? { status }
          : undefined,
      include: {
        reporter: {
          select: { id: true, email: true, profile: { select: { fullName: true } } },
        },
        reportedUser: {
          select: {
            id: true,
            email: true,
            status: true,
            profile: { select: { fullName: true, avatarUrl: true, university: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json({ reports });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const reportId = typeof body?.reportId === "string" ? body.reportId : "";
    const status = typeof body?.status === "string" ? body.status : "";
    const adminNotes = typeof body?.adminNotes === "string" ? sanitizeText(body.adminNotes) : "";
    const suspendUser = body?.suspendUser === true;

    if (!reportId || !["IN_REVIEW", "RESOLVED", "DISMISSED"].includes(status)) {
      return NextResponse.json({ error: "Valid reportId and status required" }, { status: 400 });
    }

    const report = await prisma.report.findUnique({ where: { id: reportId } });
    if (!report) return NextResponse.json({ error: "Report not found" }, { status: 404 });

    await prisma.report.update({
      where: { id: reportId },
      data: {
        status,
        adminNotes: adminNotes || report.adminNotes,
        resolvedById: status === "RESOLVED" || status === "DISMISSED" ? admin.userId : null,
        resolvedAt: status === "RESOLVED" || status === "DISMISSED" ? new Date() : null,
      },
    });

    if (suspendUser) {
      await prisma.user.update({
        where: { id: report.reportedUserId },
        data: {
          status: "SUSPENDED",
          suspendedReason: adminNotes || `Action taken on report (${report.reason})`,
        },
      });
      await revokeAllUserSessions(report.reportedUserId);
    }

    await prisma.auditLog.create({
      data: {
        actorId: admin.userId,
        action: `REPORT_${status}`,
        targetType: "REPORT",
        targetId: reportId,
        details: JSON.stringify({ adminNotes, suspendUser }),
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
