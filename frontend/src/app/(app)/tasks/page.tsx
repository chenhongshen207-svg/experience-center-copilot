"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface Task {
  id: number;
  title: string;
  desc: string;
  priority: "high" | "medium" | "low";
  due: string;
  done: boolean;
}

const MOCK_TASKS: Task[] = [
  { id: 1, title: "跟进张伟试驾反馈", desc: "A级客户，试驾ET5后未下单，需电话回访", priority: "high", due: "2026-07-30", done: false },
  { id: 2, title: "审核日报（赵销售）", desc: "7月28日日报数据异常，进店量偏高", priority: "high", due: "2026-07-29", done: false },
  { id: 3, title: "准备周末活动物料", desc: "本周末新能源汽车团购会，需准备宣传册和试驾路线", priority: "medium", due: "2026-07-31", done: false },
  { id: 4, title: "更新客户分级", desc: "本月新增客户需完成A/B/C/D分级", priority: "medium", due: "2026-07-31", done: false },
  { id: 5, title: "每周团队复盘", desc: "周五16:00开会，回顾本周销售数据和问题", priority: "low", due: "2026-08-01", done: false },
  { id: 6, title: "提交月度销售报告", desc: "汇总7月各销售数据，撰写月度总结", priority: "medium", due: "2026-07-30", done: true },
  { id: 7, title: "联系线上线索客户", desc: "本周新增12条线上线索，需48h内完成首次联系", priority: "high", due: "2026-07-29", done: true },
];

const PRIORITY_MAP = {
  high: { label: "高", cls: "bg-red-50 text-red-600" },
  medium: { label: "中", cls: "bg-amber-50 text-amber-600" },
  low: { label: "低", cls: "bg-gray-100 text-gray-500" },
};

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>(MOCK_TASKS);
  const [filter, setFilter] = useState<"all" | "pending" | "done">("pending");

  const toggleTask = (id: number) => {
    setTasks((p) => p.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const filtered = tasks.filter((t) => {
    if (filter === "pending") return !t.done;
    if (filter === "done") return t.done;
    return true;
  });

  const pendingCount = tasks.filter((t) => !t.done).length;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">任务待办</h1>
          <p className="text-sm text-gray-400 mt-0.5">{pendingCount} 项待完成</p>
        </div>
        <button className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 transition-colors">
          + 新建任务
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1 mb-5 w-fit">
        {[
          { key: "pending", label: `待完成 (${pendingCount})` },
          { key: "done", label: "已完成" },
          { key: "all", label: "全部" },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setFilter(t.key as "all" | "pending" | "done")}
            className={cn(
              "px-4 py-1.5 text-sm font-medium rounded-md transition-colors",
              filter === t.key ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Task list */}
      <div className="space-y-3">
        {filtered.map((task) => (
          <div
            key={task.id}
            className={cn(
              "bg-white border border-gray-200 rounded-xl p-4 flex items-start gap-3 transition-colors hover:border-gray-300",
              task.done && "opacity-50",
            )}
          >
            <button
              onClick={() => toggleTask(task.id)}
              className={cn(
                "w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 transition-colors",
                task.done
                  ? "bg-emerald-500 border-emerald-500 text-white"
                  : "border-gray-300 hover:border-gray-400",
              )}
            >
              {task.done && (
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              )}
            </button>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <span className={cn("text-sm font-medium", task.done ? "text-gray-400 line-through" : "text-gray-900")}>
                  {task.title}
                </span>
                <span className={cn("text-[10px] px-1.5 py-0.5 rounded-full font-medium", PRIORITY_MAP[task.priority].cls)}>
                  {PRIORITY_MAP[task.priority].label}
                </span>
              </div>
              <p className="text-xs text-gray-400">{task.desc}</p>
              <p className="text-[11px] text-gray-400 mt-1.5">截止：{task.due}</p>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="py-16 text-center text-sm text-gray-400">
          {filter === "done" ? "暂无已完成任务" : "所有任务已完成 🎉"}
        </div>
      )}
    </div>
  );
}
