"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Icon, type IconName } from "../icons";

export type ViewState = "loading" | "live" | "empty" | "error";

/**
 * Initial-load lifecycle for a page. Simulates a short fetch, and lets
 * reviewers force a state with `?state=loading|empty|error` (this replaces the
 * design canvas's "View state" tweak).
 */
export function usePageState(loadMs = 550) {
  const [view, setView] = useState<ViewState>("loading");
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    const forced = new URLSearchParams(window.location.search).get("state");
    if (forced === "loading") return;
    const t = setTimeout(() => {
      setView(forced === "empty" || forced === "error" ? forced : "live");
    }, loadMs);
    return () => clearTimeout(t);
  }, [loadMs]);

  const retry = useCallback(() => {
    setRetrying(true);
    setTimeout(() => {
      setRetrying(false);
      setView("live");
    }, 1100);
  }, []);

  return { view, retry, retrying };
}

export function Spinner({ dark = false, className = "" }: { dark?: boolean; className?: string }) {
  return <span className={`spin ${dark ? "spin-dark" : ""} ${className}`} aria-hidden="true" />;
}

export function Sk({ className = "" }: { className?: string }) {
  return <div className={`sk ${className}`} />;
}

export function EmptyState({
  icon,
  title,
  body,
  tone = "brand",
  children,
}: {
  icon: IconName;
  title: string;
  body: string;
  tone?: "brand" | "ok";
  children?: ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
      <span
        className={`flex size-16 items-center justify-center rounded-[20px] ${
          tone === "ok" ? "bg-ok-soft text-ok-ink" : "bg-brand-soft text-brand"
        }`}
      >
        <Icon name={icon} size={28} />
      </span>
      <h2 className="m-0 font-display text-xl font-semibold">{title}</h2>
      <p className="m-0 max-w-[460px] text-sm leading-normal text-muted">{body}</p>
      {children && <div className="flex flex-wrap justify-center gap-2.5">{children}</div>}
    </div>
  );
}

export function ErrorState({
  title,
  body,
  onRetry,
  retrying,
}: {
  title: string;
  body: string;
  onRetry: () => void;
  retrying: boolean;
}) {
  return (
    <div role="alert" className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-danger-soft text-danger-ink">
        <Icon name="alert" size={26} />
      </span>
      <h2 className="m-0 font-display text-xl font-semibold">{title}</h2>
      <p className="m-0 max-w-[440px] text-sm leading-normal text-muted">{body}</p>
      <button type="button" className="btn btn-p" onClick={onRetry} disabled={retrying}>
        {retrying && <Spinner />}
        {retrying ? "Trying again…" : "Try again"}
      </button>
    </div>
  );
}

/** Generic page skeleton: a row of stat tiles and a table card. */
export function TableSkeleton({ tiles = 4, rows = 5, label }: { tiles?: number; rows?: number; label: string }) {
  return (
    <div aria-busy="true" aria-label={label} className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-3.5">
        {Array.from({ length: tiles }, (_, i) => (
          <Sk key={i} className="h-24 flex-[1_1_200px] !rounded-2xl" />
        ))}
      </div>
      <div className="card flex flex-col gap-3.5 p-5">
        <Sk className="h-[38px] w-[320px] max-w-full" />
        {Array.from({ length: rows }, (_, i) => (
          <Sk key={i} className="h-[52px]" />
        ))}
      </div>
    </div>
  );
}
