"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface Props {
  lastUpdated: Date | null;
  loading?: boolean;
  onRefresh?: () => void;
  className?: string;
}

export default function LastUpdatedIndicator({ lastUpdated, loading, onRefresh, className }: Props) {
  const [, tick] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => tick((t) => t + 1), 10000);
    return () => clearInterval(timer);
  }, []);

  const secondsAgo = lastUpdated
    ? Math.floor((Date.now() - lastUpdated.getTime()) / 1000)
    : null;

  const text = lastUpdated
    ? secondsAgo! < 60
      ? `${secondsAgo}秒前`
      : `${Math.floor(secondsAgo! / 60)}分钟前`
    : "尚未更新";

  return (
    <div className={cn("flex items-center gap-2 text-xs text-gray-400", className)}>
      <div className={cn(
        "w-1.5 h-1.5 rounded-full",
        loading ? "bg-blue-400 animate-pulse" : "bg-emerald-400",
      )} />
      <span>{text}更新</span>
      {onRefresh && (
        <button
          onClick={onRefresh}
          disabled={loading}
          className="text-blue-500 hover:text-blue-600 font-medium disabled:opacity-50"
        >
          {loading ? "刷新中..." : "刷新"}
        </button>
      )}
    </div>
  );
}
