import { ChatClient } from "@/components/ChatClient";

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  const { conversationId } = await params;
  return <ChatClient activeConversationId={conversationId} />;
}
