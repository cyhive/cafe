"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hideNav = pathname === "/login";

  return (
    <>
      {!hideNav && (
        <nav className="bg-slate-900 text-white p-4 sticky top-0 z-50 shadow-md">
          <div className="container mx-auto flex justify-between items-center gap-4">
            <h1 className="text-xl font-black tracking-tighter shrink-0">RESTOSMART</h1>
            <div className="flex flex-wrap justify-end gap-x-4 gap-y-2 text-sm font-medium">
              <Link href="/" className="hover:text-blue-400 py-2 min-h-[44px] inline-flex items-center">
                Waiter
              </Link>
              <Link href="/kitchen" className="hover:text-blue-400 py-2 min-h-[44px] inline-flex items-center">
                Kitchen
              </Link>
              <Link href="/billing" className="hover:text-blue-400 py-2 min-h-[44px] inline-flex items-center">
                Billing
              </Link>
            </div>
          </div>
        </nav>
      )}
      <main className={hideNav ? "min-h-0" : undefined}>{children}</main>
    </>
  );
}
