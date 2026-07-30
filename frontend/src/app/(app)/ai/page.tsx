"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { sendChatMessage, fetchQuickPrompts } from "@/api/ai";
import type { ChatMessage, QuickPrompt } from "@/api/ai";
import { MOCK_PROMPTS, getMockReply } from "@/api/mock-ai";
import ChatMessages from "@/components/features/ai/chat-messages";
import ChatInput from "@/components/features/ai/chat-input";
import QuickPrompts from "@/components/features/ai/quick-prompts";

function now(): string {
  return new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
}

export default function AiPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: "你好！我是体验中心销售运营AI助手 👋\n\n我可以帮你查询销售数据、分析客户转化、提醒逾期跟进、查看团队排名、提供运营建议。\n\n点击下方快捷提问或直接输入你的问题。",
      timestamp: now(),
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [prompts, setPrompts] = useState<QuickPrompt[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchQuickPrompts().then(setPrompts).catch(() => setPrompts(MOCK_PROMPTS));
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = useCallback(async (text: string) => {
    const userMsg: ChatMessage = { role: "user", content: text, timestamp: now() };
    setMessages((p) => [...p, userMsg]);
    setLoading(true);

    try {
      const { reply, suggestions } = await sendChatMessage(text);
      const botMsg: ChatMessage = { role: "assistant", content: reply, timestamp: now() };
      setMessages((p) => [...p, botMsg]);
      if (suggestions.length > 0) {
        setPrompts(suggestions.map((s, i) => ({ id: `sug-${i}`, label: s, icon: "💬" })));
      }
    } catch {
      const { reply, suggestions } = getMockReply(text);
      const botMsg: ChatMessage = { role: "assistant", content: reply, timestamp: now() };
      setMessages((p) => [...p, botMsg]);
      if (suggestions.length > 0) {
        setPrompts(suggestions.map((s, i) => ({ id: `sug-${i}`, label: s, icon: "💬" })));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <div className="flex flex-col h-[calc(100vh-5rem)]">
      {/* Page Header */}
      <div className="shrink-0 mb-4">
        <h1 className="text-xl font-semibold text-gray-900">AI 助手</h1>
        <p className="text-sm text-gray-400 mt-0.5">智能销售运营分析，随时解答你的问题</p>
      </div>

      {/* Chat container */}
      <div className="flex-1 flex flex-col bg-white border border-gray-200 rounded-2xl overflow-hidden">
        {/* Quick prompts area */}
        <div className="shrink-0 px-4 pt-4 pb-2 border-b border-gray-50">
          <QuickPrompts prompts={prompts} onSelect={handleSend} />
        </div>

        {/* Messages */}
        <ChatMessages messages={messages} messagesEndRef={messagesEndRef} />

        {/* Input */}
        <ChatInput onSend={handleSend} loading={loading} />
      </div>
    </div>
  );
}
