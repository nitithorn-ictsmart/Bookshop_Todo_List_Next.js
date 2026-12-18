import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "To Do List",
  description: "Todo List CRUD (Next.js + PostgreSQL)",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <body className="min-h-screen bg-slate-100 text-slate-800 antialiased">
        {children}
      </body>
    </html>
  );
}
