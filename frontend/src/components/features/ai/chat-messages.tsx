"use client";

import type { ChatMessage } from "@/api/ai";
import { cn } from "@/lib/utils";

interface Props {
  messages: ChatMessage[];
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
}

export default function ChatMessages({ messages, messagesEndRef }: Props) {
  return (
    <div className="flex-1 overflow-auto px-4 py-4 space-y-4">
      {messages.map((m, i) => {
        const isUser = m.role === "user";
        return (
          <div key={i} className={cn("flex gap-3", isUser ? "justify-end" : "")}>
            {!isUser && (
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-sm shrink-0 mt-0.5">
                🤖
              </div>
            )}
            <div
              className={cn(
                "max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap",
                isUser
                  ? "bg-blue-500 text-white rounded-br-md"
                  : "bg-gray-100 text-gray-800 rounded-bl-md",
              )}
            >
              {m.content}
              {m.timestamp && (
                <p
                  className={cn(
                    "text-[10px] mt-1",
                    isUser ? "text-blue-200" : "text-gray-400",
                  )}
                >
                  {m.timestamp}
                </p>
              )}
            </div>
            {isUser && (
              <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-medium shrink-0 mt-0.5">
                我
              </div>
            )}
          </div>
        );
      })}
      <div ref={messagesEndRef} />
    </div>
  );
}
