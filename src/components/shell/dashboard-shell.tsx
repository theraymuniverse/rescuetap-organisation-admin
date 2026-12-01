"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { Icon } from "../icons";

export function DashboardShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const path = usePathname();

  useEffect(() => setMenuOpen(false), [path]);

  return (
    <div className="flex min-h-screen items-stretch bg-canvas text-ink">
      <a
        href="#main"
        className="sr-only-x focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[80] focus:rounded-lg focus:bg-white focus:px-3 focus:py-2"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <div className="hidden w-[248px] flex-none border-r border-line bg-white lg:flex">
        <div className="sticky top-0 h-screen w-full overflow-y-auto">
          <Sidebar />
        </div>
      </div>

      {/* Mobile sidebar */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex bg-ink/45 lg:hidden">
          <div className="relative h-full w-[280px] max-w-[85vw] overflow-y-auto bg-white [animation:din_.2s_ease-out]">
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
              className="btn btn-g absolute top-4 right-3 size-9 !p-0"
            >
              <Icon name="x" size={16} />
            </button>
            <Sidebar onNavigate={() => setMenuOpen(false)} />
          </div>
          <button type="button" aria-label="Close menu" tabIndex={-1} className="flex-1" onClick={() => setMenuOpen(false)} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="border-b border-line bg-white">
          <Topbar onMenu={() => setMenuOpen(true)} />
        </div>
        <main
          id="main"
          className="mx-auto box-border flex w-full max-w-[1320px] flex-col gap-5 px-[clamp(16px,3vw,32px)] pt-6 pb-12"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
