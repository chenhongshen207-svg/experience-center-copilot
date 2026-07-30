"use client";

import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";

interface Props {
  onSend: (message: string) => void;
  loading: boolean;
}

export default function ChatInput({ onSend, loading }: Props) {
  const [input, setInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + "px";
    }
  }, [input]);

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed || loading) return;
    onSend(trimmed);
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="border-t border-gray-200 px-4 py-3">
      <div className="flex items-end gap-3">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={'输入你想了解的内容，如"今日数据概览"...'}
          rows={1}
          maxLength={2000}
          disabled={loading}
          className="flex-1 resize-none outline-none text-sm py-2.5 px-3 border border-gray-200 rounded-xl focus:border-blue-400 transition-colors disabled:bg-gray-50"
        />
        <button
          onClick={handleSend}
          disabled={!input.trim() || loading}
          className={cn(
            "px-4 py-2.5 rounded-xl text-sm font-medium transition-colors shrink-0",
            input.trim() && !loading
              ? "bg-blue-500 text-white hover:bg-blue-600"
              : "bg-gray-100 text-gray-400 cursor-not-allowed",
          )}
        >
          {loading ? (
            <span className="inline-flex items-center gap-1">
              <span className="w-3.5 h-3.5 border-2 border-gray-300 border-t-gray-500 rounded-full animate-spin" />
            </span>
          ) : (
            "发送"
          )}
        </button>
      </div>
      <p className="text-[10px] text-gray-400 mt-2 text-center">
        AI助手仅供运营参考，关键决策请结合实际情况判断。
      </p>
    </div>
  );
}
