import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";

export const metadata: Metadata = {
  title: "RestoSmart Pro",
  description: "Modern Restaurant Management System",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900">
        <nav className="bg-slate-900 text-white p-4 sticky top-0 z-50 shadow-md">
          <div className="container mx-auto flex justify-between items-center">
            <h1 className="text-xl font-black tracking-tighter">RESTOSMART</h1>
            <div className="space-x-6 text-sm font-medium">
              <Link href="/" className="hover:text-blue-400">Waiter</Link>
              <Link href="/kitchen" className="hover:text-blue-400">Kitchen</Link>
              <Link href="/billing" className="hover:text-blue-400">Billing</Link>
            </div>
          </div>
        </nav>
        <main>{children}</main>
      </body>
    </html>
  );
}