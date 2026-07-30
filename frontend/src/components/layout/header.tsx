import { Bell } from "lucide-react";

export default function Header() {
  return (
    <header className="h-14 bg-white/70 backdrop-blur-xl border-b border-gray-200 flex items-center justify-between px-6 sticky top-0 z-20">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm">
        <span className="text-gray-400">首页</span>
        <span className="text-gray-300">/</span>
        <span className="text-gray-700 font-medium">看板</span>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-4">
        <button className="relative p-2 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors">
          <Bell size={18} />
          <span className="absolute top-1 right-1 w-[18px] h-[18px] rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center leading-none">
            3
          </span>
        </button>
        <div className="flex items-center gap-2 cursor-pointer rounded-lg hover:bg-gray-100 px-2 py-1.5 transition-colors">
          <div className="w-7 h-7 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-semibold">
            张
          </div>
          <span className="text-sm text-gray-700">张明</span>
          <svg className="w-3 h-3 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M6 9l6 6 6-6" /></svg>
        </div>
      </div>
    </header>
  );
}
