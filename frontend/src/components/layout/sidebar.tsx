import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  BarChart3,
  Users,
  FileText,
  Sparkles,
  Settings,
  Upload,
  Car,
  CheckSquare,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

interface NavItem {
  icon: LucideIcon;
  label: string;
  href: string;
  badge?: number;
}

const primaryNav: NavItem[] = [
  { icon: LayoutDashboard, label: "首页看板", href: "/dashboard" },
  { icon: BarChart3, label: "销售分析", href: "/analytics" },
  { icon: Users, label: "客户中心", href: "/customers" },
  { icon: FileText, label: "日报管理", href: "/daily-report" },
  { icon: Sparkles, label: "AI 助手", href: "/ai" },
  { icon: Settings, label: "设置", href: "/settings" },
];

const workspaceNav: NavItem[] = [
  { icon: Upload, label: "数据导入", href: "/data-entry" },
  { icon: Car, label: "试驾管理", href: "/test-drives" },
  { icon: CheckSquare, label: "任务待办", href: "/tasks", badge: 3 },
];

export default function Sidebar() {
  const pathname = typeof window !== "undefined" ? window.location.pathname : "";

  return (
    <aside className="fixed left-0 top-0 h-screen w-[240px] bg-[#F9FAFB] border-r border-gray-200 flex flex-col z-30">
      {/* Logo */}
      <div className="h-14 flex items-center gap-3 px-5 border-b border-gray-200">
        <div className="w-8 h-8 rounded-lg bg-blue-500 flex items-center justify-center">
          <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        <span className="text-sm font-semibold text-gray-900 whitespace-nowrap">运营助手</span>
      </div>

      {/* Primary Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {primaryNav.map((item) => {
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 h-[42px] px-3 rounded-lg text-sm font-medium transition-colors",
                isActive
                  ? "bg-blue-50 text-blue-600 border-l-[3px] border-blue-500 pl-[9px]"
                  : "text-gray-500 hover:bg-gray-100 hover:text-gray-700"
              )}
            >
              <item.icon size={20} />
              {item.label}
            </Link>
          );
        })}

        {/* Workspace section */}
        <div className="pt-6 pb-1">
          <p className="px-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
            工作区
          </p>
          {workspaceNav.map((item) => {
            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 h-[42px] px-3 rounded-lg text-sm font-medium transition-colors",
                  isActive
                    ? "bg-blue-50 text-blue-600 border-l-[3px] border-blue-500 pl-[9px]"
                    : "text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                )}
              >
                <item.icon size={20} />
                <span className="flex-1">{item.label}</span>
                {item.badge && (
                  <span className="w-5 h-5 rounded-full bg-red-500 text-white text-[11px] font-semibold flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* User info at bottom */}
      <div className="border-t border-gray-200 p-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center text-xs font-semibold text-gray-600">
            张
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">张明（管理员）</p>
            <p className="text-xs text-gray-400">管理员</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
