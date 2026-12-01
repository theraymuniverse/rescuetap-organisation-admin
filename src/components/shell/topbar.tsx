"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "../icons";
import { selectActiveAlerts, useDb } from "@/lib/api/db";
import { ADMIN_NAME } from "@/lib/mock/incidents";
import { driverCode } from "@/lib/mock/drivers";
import { initials } from "@/lib/format";

type Hit = { label: string; sub: string; href: string };

/** Global search across members, passes and plates. ⌘K / Ctrl+K focuses it. */
function GlobalSearch() {
  const router = useRouter();
  const ref = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const members = useDb((s) => s.members);
  const passes = useDb((s) => s.passes);
  const drivers = useDb((s) => s.drivers);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const term = q.trim().toLowerCase();
  const hits: Hit[] = !term
    ? []
    : [
        ...members
          .filter((m) => `${m.first} ${m.last} ${m.email}`.toLowerCase().includes(term))
          .slice(0, 4)
          .map((m) => ({ label: `${m.first} ${m.last}`, sub: `Member · ${m.email}`, href: `/members?q=${encodeURIComponent(m.first + " " + m.last)}` })),
        ...passes
          .filter((p) => `${p.name} ${p.code} ${p.plate}`.toLowerCase().includes(term))
          .slice(0, 4)
          .map((p) => ({ label: `${p.code} · ${p.name}`, sub: `Visitor pass · ${p.date}`, href: `/visitors?q=${encodeURIComponent(p.code)}` })),
        ...drivers
          .filter((d) => `${d.first} ${d.last} ${d.plate} ${driverCode(d.id)}`.toLowerCase().includes(term))
          .slice(0, 4)
          .map((d) => ({ label: `${d.plate} · ${d.first} ${d.last}`, sub: `Driver · ${d.vehicle}`, href: `/vehicles?q=${encodeURIComponent(d.plate)}` })),
      ];

  const go = (h: Hit) => {
    setOpen(false);
    setQ("");
    router.push(h.href);
  };

  return (
    <div className="relative min-w-[180px] flex-[0_1_340px]">
      <label className="flex h-10 items-center gap-2 rounded-[10px] border border-line bg-panel pr-2 pl-3 text-subtle focus-within:border-brand">
        <Icon name="search" size={17} />
        <span className="sr-only-x">Search</span>
        <input
          ref={ref}
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && hits[0]) go(hits[0]);
            if (e.key === "Escape") setOpen(false);
          }}
          placeholder="Search members, passes, plates"
          className="min-w-0 flex-1 border-0 bg-transparent text-sm text-ink outline-none focus-visible:outline-none"
        />
        <kbd className="rounded-md border border-line-2 bg-white px-1.5 py-0.5 font-sans text-[11px] font-semibold text-muted">⌘K</kbd>
      </label>
      {open && term && (
        <div className="absolute top-12 right-0 left-0 z-40 overflow-hidden rounded-xl border border-line bg-white shadow-[0_12px_32px_-12px_rgba(16,24,40,0.3)]">
          {hits.length === 0 ? (
            <p className="m-0 px-3.5 py-3 text-[13px] text-muted">No matches for “{q}”</p>
          ) : (
            <ul className="m-0 list-none p-1">
              {hits.map((h) => (
                <li key={h.href + h.label}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => go(h)}
                    className="flex w-full flex-col items-start gap-0.5 rounded-lg px-2.5 py-2 text-left hover:bg-canvas"
                  >
                    <span className="text-[13px] font-semibold text-ink">{h.label}</span>
                    <span className="text-xs text-muted">{h.sub}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const alerts = useDb(selectActiveAlerts);
  return (
    <header className="flex w-full flex-wrap items-center justify-between gap-3 bg-white px-[clamp(16px,3vw,32px)] py-3.5">
      <div className="flex flex-1 items-center gap-2.5">
        <button
          type="button"
          onClick={onMenu}
          aria-label="Open menu"
          className="btn btn-g size-10 !p-0 lg:hidden"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <GlobalSearch />
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <Link
          href="/verify"
          className="flex h-10 items-center gap-2 rounded-[10px] border border-line-2 bg-white px-3.5 text-[13px] font-semibold text-ink-2 no-underline hover:bg-canvas"
        >
          <Icon name="scanLine" size={17} />
          Verify visitor
        </Link>
        <Link
          href="/emergencies"
          aria-label={`Notifications: ${alerts} active emergencies`}
          className="relative flex size-10 items-center justify-center rounded-full border border-line bg-white text-ink-2 hover:bg-canvas"
        >
          <Icon name="bell" size={18} />
          {alerts > 0 && (
            <span className="absolute top-[9px] right-2.5 size-2 rounded-full border-2 border-white bg-brand" />
          )}
        </Link>
        <Link href="/settings" className="flex items-center gap-2.5 px-1.5 no-underline">
          <span
            aria-hidden="true"
            className="flex size-10 items-center justify-center rounded-full bg-brand-soft text-[13px] font-bold text-brand"
          >
            {initials(ADMIN_NAME, 2)}
          </span>
          <span className="hidden flex-col sm:flex">
            <span className="text-[13px] font-semibold text-ink">{ADMIN_NAME}</span>
            <span className="text-xs text-subtle">Organization admin</span>
          </span>
        </Link>
      </div>
    </header>
  );
}
