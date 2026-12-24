import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { emitToConversation } from "@/lib/realtime";
import { handleApiError } from "@/lib/api-utils";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    const { id } = await context.params;

    const message = await prisma.message.findUnique({ where: { id } });
    if (!message) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }
    if (message.senderId !== session.userId && session.role !== "ADMIN") {
      return NextResponse.json({ error: "You can only delete your own messages" }, { status: 403 });
    }

    await prisma.message.update({
      where: { id },
      data: { deletedForAll: true, content: "Message deleted" },
    });

    emitToConversation(message.conversationId, "message:deleted", {
      conversationId: message.conversationId,
      messageId: id,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
