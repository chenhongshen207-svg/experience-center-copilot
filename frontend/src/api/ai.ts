import apiClient from "./client";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface QuickPrompt {
  id: string;
  label: string;
  icon: string;
}

export async function sendChatMessage(
  message: string,
  context?: string,
): Promise<{ reply: string; suggestions: string[] }> {
  const { data } = await apiClient.post("/ai/chat", { message, context });
  return data.data;
}

export async function fetchQuickPrompts(): Promise<QuickPrompt[]> {
  const { data } = await apiClient.get("/ai/quick-prompts");
  return data.data.prompts;
}
