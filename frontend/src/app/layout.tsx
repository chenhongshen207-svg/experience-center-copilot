import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "运营助手 · 新能源体验中心",
  description: "新能源汽车体验中心销售运营AI助手",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
