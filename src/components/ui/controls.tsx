"use client";

import Link from "next/link";
import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import { Icon } from "../icons";
import { qrCells } from "@/lib/format";
import { setHidePii, useDb } from "@/lib/api/db";

/* ---------------------------- Page header ---------------------------- */

export function PageHeader({
  title,
  subtitle,
  badge,
  actions,
}: {
  title: string;
  subtitle?: ReactNode;
  badge?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3.5">
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="m-0 font-display text-[28px] font-semibold tracking-[-0.01em]">{title}</h1>
          {badge && (
            <span className="rounded-xl border border-line bg-white px-[9px] py-[3px] text-xs font-semibold text-muted">
              {badge}
            </span>
          )}
        </div>
        {subtitle && <p className="m-0 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

/* -------------------------- Segmented tabs --------------------------- */

export interface SegOption<T extends string> {
  id: T;
  label: string;
  count?: number;
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  stretch = false,
  highlightActiveCount = false,
  size = "md",
  className = "",
}: {
  options: SegOption<T>[];
  value: T;
  onChange: (v: T) => void;
  stretch?: boolean;
  highlightActiveCount?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const h = size === "sm" ? "h-[30px] text-[13px]" : size === "lg" ? "h-10 text-sm" : "h-[34px] text-[13px]";
  return (
    <div className={`flex flex-wrap gap-0.5 rounded-xl bg-canvas p-1 ${className}`}>
      {options.map((o) => {
        const on = o.id === value;
        const hot = on && highlightActiveCount && !!o.count;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.id)}
            className={`flex items-center justify-center gap-1.5 rounded-[9px] px-3.5 font-semibold ${h} ${stretch ? "flex-1" : ""} ${
              on ? "bg-white text-ink shadow-[0_1px_3px_rgba(16,24,40,.12)]" : "text-muted"
            }`}
          >
            {o.label}
            {o.count !== undefined && (
              <span
                className={`flex h-[18px] min-w-[18px] items-center justify-center rounded-[9px] px-[5px] text-[11px] font-bold ${
                  hot ? "bg-brand text-white" : "bg-line-2 text-ink-2"
                }`}
              >
                {o.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Pill-style toggle chips (e.g. "Email / SMS", "Low / Medium / High"). */
export function ChoiceChips<T extends string>({
  options,
  value,
  onChange,
  className = "",
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.id)}
            className={`h-[38px] rounded-[10px] border px-3.5 text-[13px] font-semibold ${
              on ? "border-brand-line bg-brand-soft text-brand" : "border-line-2 bg-white text-ink-2"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------ Search ------------------------------- */

export function SearchBox({
  value,
  onChange,
  placeholder,
  label,
  className = "",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  label: string;
  className?: string;
}) {
  return (
    <label
      className={`flex h-10 items-center gap-2 rounded-[10px] border border-line px-3 text-subtle focus-within:border-brand ${className}`}
    >
      <Icon name="search" size={16} />
      <span className="sr-only-x">{label}</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="min-w-0 flex-1 border-0 bg-transparent text-[13px] text-ink outline-none focus-visible:outline-none"
      />
    </label>
  );
}

/* ------------------------------ Status ------------------------------- */

export interface StatusStyle {
  label: string;
  bg: string;
  fg: string;
  dot: string;
  border?: string;
}

export function StatusPill({ st, size = "sm" }: { st: StatusStyle; size?: "sm" | "md" }) {
  return (
    <span
      className={`inline-flex items-center gap-[5px] rounded-full border font-bold whitespace-nowrap ${
        size === "md" ? "h-6 px-[9px] text-xs" : "h-[22px] px-2 text-[11px]"
      }`}
      style={{ background: st.bg, color: st.fg, borderColor: st.border ?? st.bg }}
    >
      <span className="size-1.5 rounded-full" style={{ background: st.dot }} />
      {st.label}
    </span>
  );
}

/* ------------------------------ Forms -------------------------------- */

export function Field({
  label,
  error,
  hint,
  className = "",
  children,
}: {
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`flex flex-col gap-1.5 text-[13px] font-semibold text-ink-2 ${className}`}>
      <span>
        {label}
        {hint && <span className="ml-1 font-normal text-muted">{hint}</span>}
      </span>
      {children}
      {error && <span className="text-xs font-medium text-danger-ink">{error}</span>}
    </label>
  );
}

export function TextInput({ invalid, className = "", ...rest }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input className={`inp !h-11 ${className}`} aria-invalid={invalid || undefined} {...rest} />;
}

export function TextArea({ invalid, className = "", ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return (
    <textarea
      className={`inp !h-auto min-h-[88px] resize-y !py-3 leading-normal ${className}`}
      aria-invalid={invalid || undefined}
      {...rest}
    />
  );
}

export function FormErrorSummary({ count, noun }: { count: number; noun: string }) {
  if (!count) return null;
  return (
    <div role="alert" className="rounded-xl border border-[#FECDCA] bg-danger-soft px-3.5 py-3 text-[13px] font-semibold text-[#912018]">
      Fix {count} field{count === 1 ? "" : "s"} to {noun}.
    </div>
  );
}

/* ------------------------------- Misc -------------------------------- */

export function StatTile({
  value,
  label,
  sub,
  bg,
  fg,
}: {
  value: ReactNode;
  label: string;
  sub: string;
  bg: string;
  fg: string;
}) {
  return (
    <div className="card flex flex-[1_1_180px] items-center gap-3.5 px-5 py-[18px]">
      <span
        className="flex size-[42px] flex-none items-center justify-center rounded-xl text-[15px] font-bold"
        style={{ background: bg, color: fg }}
      >
        {value}
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="text-sm font-semibold">{label}</span>
        <span className="text-xs text-muted">{sub}</span>
      </span>
    </div>
  );
}

export function UsageTile({
  label,
  used,
  total,
  line,
  className = "",
}: {
  label: string;
  used: number;
  total: number;
  line: string;
  className?: string;
}) {
  const full = used >= total;
  return (
    <div className={`card flex flex-[1_1_240px] flex-col gap-2.5 px-5 py-[18px] ${className}`}>
      <span className="flex justify-between text-sm font-semibold">
        <span>{label}</span>
        <span className="font-medium text-muted">
          {used} of {total} used
        </span>
      </span>
      <span className="block h-2 overflow-hidden rounded bg-row">
        <span
          className="block h-full rounded"
          style={{ width: `${Math.min(100, Math.round((used / total) * 100))}%`, background: full ? "#F5A30B" : "#DE2A32" }}
        />
      </span>
      <span className="text-xs text-muted">{line}</span>
    </div>
  );
}

export function PiiToggle() {
  const hide = useDb((s) => s.hidePii);
  return (
    <button type="button" className={`btn btn-g ${hide ? "bg-brand-soft!" : ""}`} aria-pressed={hide} onClick={() => setHidePii(!hide)}>
      <Icon name="eye" size={17} />
      {hide ? "Show personal data" : "Hide personal data"}
    </button>
  );
}

export function Avatar({ text, bg, size = 36, className = "" }: { text: string; bg: string; size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`flex flex-none items-center justify-center rounded-full font-bold text-white ${className}`}
      style={{ width: size, height: size, background: bg, fontSize: size >= 48 ? 16 : 12 }}
    >
      {text}
    </span>
  );
}

export function QrGrid({ code, faded = false, label }: { code: string; faded?: boolean; label: string }) {
  const cells = qrCells(code);
  return (
    <div
      role="img"
      aria-label={label}
      className="grid size-[150px] flex-none grid-cols-[repeat(21,minmax(0,1fr))] grid-rows-[repeat(21,minmax(0,1fr))] rounded-xl border border-line p-2"
      style={{ opacity: faded ? 0.3 : 1 }}
    >
      {cells.map((on, i) => (
        <span key={i} className={on ? "bg-ink" : "bg-white"} />
      ))}
    </div>
  );
}

export function FactList({ facts }: { facts: [string, ReactNode][] }) {
  return (
    <div className="flex flex-col rounded-[14px] border border-line">
      {facts.map(([k, v], i) => (
        <div key={k} className={`flex justify-between gap-3 px-3.5 py-[11px] text-[13px] ${i ? "border-t border-row" : ""}`}>
          <span className="text-muted">{k}</span>
          <span className="text-right font-semibold text-ink">{v}</span>
        </div>
      ))}
    </div>
  );
}

export function FullBanner({ children, href, cta }: { children: ReactNode; href: string; cta: string }) {
  return (
    <div role="status" className="flex flex-wrap items-center gap-3 rounded-[14px] border border-[#FEDF89] bg-warn-soft px-4 py-3.5 text-[#7A2E0E]">
      <Icon name="alert" size={18} />
      <span className="flex-[1_1_260px] text-[13px] leading-normal">{children}</span>
      <Link href={href} className="btn btn-g !h-[34px] !rounded-[10px] !px-3 !text-xs">
        {cta}
      </Link>
    </div>
  );
}
