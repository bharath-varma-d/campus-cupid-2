import prisma from "./db";
import { emitToUser } from "./realtime";
import { sendEmail, buildEmailTemplate } from "./email";

export interface CreateNotificationInput {
  userId: string;
  actorId?: string | null;
  type: "MATCH" | "LIKE" | "SUPER_LIKE" | "MESSAGE" | "PROFILE_VIEW" | "SECURITY" | "SYSTEM" | "MODERATION";
  title: string;
  body: string;
  link?: string;
  metadata?: Record<string, unknown>;
}

export async function createNotification(input: CreateNotificationInput) {
  const user = await prisma.user.findUnique({
    where: { id: input.userId },
    select: { email: true, preferences: true },
  });
  if (!user) return null;

  const pref = user.preferences;
  // Respect per-category notification toggles
  if (input.type === "MATCH" && pref && !pref.matchAlerts) return null;
  if (input.type === "MESSAGE" && pref && !pref.messageAlerts) return null;
  if ((input.type === "LIKE" || input.type === "SUPER_LIKE") && pref && !pref.likeAlerts) return null;
  if (input.type === "SECURITY" && pref && !pref.securityAlerts) return null;

  const notification = await prisma.notification.create({
    data: {
      userId: input.userId,
      actorId: input.actorId ?? null,
      type: input.type,
      title: input.title,
      body: input.body,
      link: input.link ?? null,
      metadata: JSON.stringify(input.metadata ?? {}),
    },
    include: {
      actor: {
        select: {
          id: true,
          profile: { select: { fullName: true, avatarUrl: true } },
        },
      },
    },
  });

  emitToUser(input.userId, "notification:new", notification);

  const shouldEmail =
    pref?.emailNotifications &&
    ["MATCH", "SECURITY", "MODERATION"].includes(input.type);

  if (shouldEmail) {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const fullLink = input.link ? `${appUrl}${input.link}` : appUrl;
    const result = await sendEmail({
      to: user.email,
      subject: `${input.title} — Campus Cupid`,
      text: `${input.title}\n\n${input.body}\n\n${fullLink}`,
      html: buildEmailTemplate(input.title, input.body, "Open Campus Cupid", fullLink),
    });
    if (result.sent) {
      await prisma.notification.update({
        where: { id: notification.id },
        data: { emailSent: true },
      });
    }
  }

  return notification;
}
