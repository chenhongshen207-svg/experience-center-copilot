"use client";

import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#F9FAFB]">
      <Sidebar />
      <div className="ml-[240px]">
        <Header />
        <main className="p-8 max-w-[1280px]">{children}</main>
      </div>
    </div>
  );
}
