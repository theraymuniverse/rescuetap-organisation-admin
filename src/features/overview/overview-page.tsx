"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { EmptyState, ErrorState, Sk, usePageState } from "@/components/ui/page-state";
import { PageHeader, Segmented } from "@/components/ui/controls";
import { useToast } from "@/components/ui/toast";
import { selectActiveAlerts, selectOnSite, selectUnacked, useDb } from "@/lib/api/db";
import {
  MAP_COLS,
  MAP_ROWS,
  MIN_MI,
  MONTHS_FULL,
  NOW_MI,
  RED,
  URG,
  computeOverview,
  type Basis,
  type Metric,
  type Overview,
  type OverviewFilters,
} from "@/lib/analytics";

export function OverviewPage() {
  const { view, retry, retrying } = usePageState();
  const toast = useToast();
  const [f, setF] = useState<OverviewFilters>({ view: "month", mi: NOW_MI, metric: "alerts", cat: "", urg: "", basis: "all" });
  const [hi, setHi] = useState<number | null>(null);
  const data = useMemo(() => computeOverview(f), [f]);
  const set = (patch: Partial<OverviewFilters>) => {
    setF((s) => ({ ...s, ...patch }));
    setHi(null);
  };

  if (view !== "live") {
    return (
      <>
        <PageHeader title="Overview" />
        {view === "loading" && <OverviewSkeleton />}
        {view === "empty" && (
          <EmptyState
            icon="trend"
            title="No incidents yet"
            body="When members raise an SOS or send a report, this page fills with monthly trends, priorities and a heat map of hotspots."
          >
            <Link href="/members" className="btn btn-p">
              Invite members
            </Link>
            <Link href="/settings?tab=notify" className="btn btn-g">
              Set up alerts
            </Link>
          </EmptyState>
        )}
        {view === "error" && (
          <ErrorState
            title="We couldn’t load your analytics"
            body="Live emergency alerts are not affected. They still reach you by push and SMS."
            onRetry={retry}
            retrying={retrying}
          />
        )}
      </>
    );
  }

  const isMonth = f.view === "month";
  const chips = [
    f.urg && { label: `Priority: ${f.urg}`, clear: () => set({ urg: "" }) },
    f.cat && { label: `Category: ${f.cat}`, clear: () => set({ cat: "" }) },
  ].filter(Boolean) as { label: string; clear: () => void }[];

  return (
    <>
      <PageHeader
        title="Overview"
        badge="Sample data"
        subtitle={`How incidents in your organization are trending · ${data.label}`}
        actions={
          <>
            <div className="flex gap-0.5 rounded-xl border border-line bg-white p-1">
              {(
                [
                  ["month", "Month"],
                  ["year", "12 months"],
                ] as const
              ).map(([id, lb]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={f.view === id}
                  onClick={() => set({ view: id })}
                  className={`h-8 rounded-lg px-3 text-[13px] font-semibold ${f.view === id ? "bg-brand-soft text-brand" : "text-muted"}`}
                >
                  {lb}
                </button>
              ))}
            </div>
            {isMonth && (
              <div className="flex h-[42px] items-center gap-0.5 rounded-xl border border-line bg-white px-1">
                <button
                  type="button"
                  className="ghost-hover flex size-8 items-center justify-center rounded-lg text-ink-2"
                  onClick={() => set({ mi: Math.max(MIN_MI, f.mi - 1) })}
                  disabled={f.mi <= MIN_MI}
                  aria-label="Previous month"
                >
                  <Icon name="chevronLeft" size={16} />
                </button>
                <span className="flex min-w-[140px] items-center justify-center gap-2 text-[13px] font-semibold">
                  <Icon name="calendar" size={16} className="text-subtle" />
                  {MONTHS_FULL[f.mi % 12]} {Math.floor(f.mi / 12)}
                </span>
                <button
                  type="button"
                  className="ghost-hover flex size-8 items-center justify-center rounded-lg text-ink-2"
                  onClick={() => set({ mi: Math.min(NOW_MI, f.mi + 1) })}
                  disabled={f.mi >= NOW_MI}
                  aria-label="Next month"
                >
                  <Icon name="chevronRight" size={16} />
                </button>
              </div>
            )}
            <button
              type="button"
              className="btn btn-p btn-shadow"
              onClick={() =>
                toast("Report exported", `rescuetap-overview-${isMonth ? "month" : "12-months"}.pdf saved to your downloads`)
              }
            >
              <Icon name="download" size={17} />
              Export
            </button>
          </>
        }
      />

      <LiveStatus />

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-muted">Filtered by</span>
          {chips.map((c) => (
            <span key={c.label} className="flex h-[30px] items-center gap-1 rounded-full border border-line bg-white pr-1 pl-3 text-xs font-semibold">
              {c.label}
              <button
                type="button"
                onClick={c.clear}
                aria-label={`Remove filter ${c.label}`}
                className="flex size-[22px] items-center justify-center rounded-full bg-canvas text-ink-2"
              >
                <Icon name="x" size={12} strokeWidth={2.6} />
              </button>
            </span>
          ))}
          <button type="button" onClick={() => set({ cat: "", urg: "" })} className="h-[30px] px-2 text-xs font-semibold text-brand">
            Clear all
          </button>
          <span className="text-xs text-muted">
            These filters apply to reports and the heat map. Alerts have no category, so alert numbers don&apos;t change.
          </span>
        </div>
      )}

      <KpiRow data={data} metric={f.metric} onPick={(metric) => set({ metric })} />

      <div className="flex flex-wrap gap-4">
        <TrendCard data={data} hi={hi} setHi={setHi} />
        <GaugeCard data={data} />
      </div>

      <div className="flex flex-wrap gap-4">
        <PriorityCard data={data} f={f} set={set} />
        <WeekCard data={data} />
      </div>

      <div className="flex flex-wrap gap-4">
        <HeatMapCard data={data} basis={f.basis} setBasis={(basis) => set({ basis })} />
        <HotspotsCard data={data} />
      </div>
    </>
  );
}

function LiveStatus() {
  const active = useDb(selectActiveAlerts);
  const unacked = useDb(selectUnacked);
  const onSite = useDb(selectOnSite);
  const oldest = useDb((s) => s.incidents.find((i) => i.status !== "resolved" && i.mins !== undefined && i.status === "new") ?? s.incidents.find((i) => i.status !== "resolved"));

  if (active === 0) {
    return (
      <section aria-label="Live status" className="flex flex-wrap items-center gap-3.5 rounded-2xl border border-[#ABEFC6] bg-white py-3.5 pr-4 pl-[18px]">
        <span className="size-2.5 flex-none rounded-full bg-ok" />
        <span className="flex-[1_1_260px] text-sm font-bold text-ok-ink">No active emergencies · everyone is safe right now</span>
        <Link href="/visitors" className="text-[13px] text-muted no-underline">
          <b className="text-ink">{onSite}</b> visitors on site
        </Link>
      </section>
    );
  }

  return (
    <section aria-label="Live status" className="flex flex-wrap items-center gap-3.5 rounded-2xl border border-brand-line bg-white py-3.5 pr-4 pl-[18px]">
      <span className="pulse-dot size-2.5 flex-none rounded-full bg-brand" />
      <div className="flex flex-[1_1_260px] flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="text-sm font-bold text-brand-dark">
          {active} active emergenc{active === 1 ? "y" : "ies"}
        </span>
        <span className="text-[13px] text-muted">
          {oldest && `Oldest raised ${oldest.ago} in ${oldest.place}, ${oldest.state}`}
          {unacked > 0 ? ` · ${unacked} not yet acknowledged` : " · all acknowledged"}
        </span>
      </div>
      <Link href="/visitors" className="text-[13px] text-muted no-underline">
        <b className="text-ink">{onSite}</b> visitors on site
      </Link>
      <Link
        href="/emergencies"
        className="flex h-9 items-center gap-1.5 rounded-[10px] bg-brand px-3.5 text-[13px] font-semibold text-white no-underline hover:bg-brand-dark hover:text-white"
      >
        Respond now
        <Icon name="chevronRight" size={16} />
      </Link>
    </section>
  );
}

function KpiRow({ data, metric, onPick }: { data: Overview; metric: Metric; onPick: (m: Metric) => void }) {
  return (
    <section aria-label="Key numbers. Pick one to see its trend." className="flex flex-wrap gap-3.5">
      {data.kpis.map((k) => {
        const sel = k.id === metric;
        const pill = sel
          ? "bg-white/[0.22] text-white"
          : k.tone === "up"
            ? "bg-ok-soft text-ok-ink"
            : k.tone === "down"
              ? "bg-danger-soft text-danger-ink"
              : "bg-row text-ink-2";
        return (
          <button
            key={k.id}
            type="button"
            aria-pressed={sel}
            onClick={() => onPick(k.id)}
            className={`flex min-w-0 flex-[1_1_210px] flex-col items-stretch gap-3.5 rounded-2xl border px-5 py-[18px] text-left ${
              sel ? "border-brand bg-brand text-white shadow-[0_10px_24px_-12px_rgba(222,42,50,0.7)]" : "border-line bg-white text-ink hover:border-line-3"
            }`}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold">{k.label}</span>
              <span className={`flex size-9 items-center justify-center rounded-[10px] ${sel ? "bg-white/20 text-white" : "bg-brand-soft text-brand"}`}>
                <Icon name={k.icon} size={18} />
              </span>
            </span>
            <span className="flex flex-wrap items-center gap-2.5">
              <span className="font-display text-[32px] leading-none font-semibold tracking-[-0.01em] tabular-nums">{k.value}</span>
              <span className={`flex h-[22px] items-center rounded-full px-2 text-xs font-bold ${pill}`}>{k.delta}</span>
            </span>
            <span className={`text-xs ${sel ? "text-white" : "text-muted"}`}>{k.sub}</span>
          </button>
        );
      })}
    </section>
  );
}

function CardHead({ id, title, sub, children }: { id: string; title: string; sub: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex flex-col gap-1">
        <h2 id={id} className="m-0 font-display text-[17px] font-semibold">
          {title}
        </h2>
        <span className="text-[13px] text-muted">{sub}</span>
      </div>
      {children}
    </div>
  );
}

function TrendCard({ data, hi, setHi }: { data: Overview; hi: number | null; setHi: (i: number | null) => void }) {
  const c = data.chart;
  const ti = hi ?? c.peakI;
  const onCur = ti < c.elapsed;
  const tyv = onCur ? c.curV[ti] : ti < c.prevLen ? c.prevV[ti] : 0;
  const tx = c.N > 1 ? (ti / (c.N - 1)) * 100 : 50;
  const ty = c.yPct(tyv);
  const bx = Math.max(9, Math.min(91, tx));

  return (
    <section aria-labelledby="trend-h" className="card flex min-w-0 flex-[2_1_560px] flex-col gap-[18px] p-[22px]">
      <CardHead id="trend-h" title={c.title} sub={c.sub}>
        <div className="flex flex-wrap gap-4 text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <span className="h-[3px] w-4 rounded-sm bg-brand" />
            {c.curName}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0 w-4 border-t-2 border-dashed border-faint" />
            {c.prevName}
          </span>
        </div>
      </CardHead>
      <div role="img" aria-label={c.aria} className="flex flex-col gap-2">
        <div className="relative mt-11 ml-[34px] h-[230px]">
          {c.ticks.map((t) => (
            <div
              key={t.v}
              className={`absolute right-0 left-0 h-0 border-t border-line ${t.dashed ? "border-dashed" : ""}`}
              style={{ bottom: `${t.pos}%` }}
            >
              <span className="absolute -top-2 -left-[34px] w-7 text-right text-[11px] text-subtle tabular-nums">{t.v}</span>
            </div>
          ))}
          <div className="absolute inset-0 flex" onMouseLeave={() => setHi(null)}>
            {Array.from({ length: c.N }, (_, i) => (
              <div
                key={i}
                onMouseEnter={() => setHi(i)}
                className="h-full flex-1 rounded-md"
                style={{ background: i === ti ? "rgba(222,42,50,0.05)" : "transparent" }}
              />
            ))}
          </div>
          <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible">
            <defs>
              <linearGradient id="rtArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={RED} stopOpacity="0.22" />
                <stop offset="1" stopColor={RED} stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={c.areaPath} fill="url(#rtArea)" />
            <path d={c.prevPath} fill="none" stroke="#98A2B3" strokeWidth="2" strokeDasharray="6 6" vectorEffect="non-scaling-stroke" />
            <path d={c.linePath} fill="none" stroke={RED} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="pointer-events-none absolute bottom-0 w-0 border-l border-dashed border-line-3" style={{ left: `${tx}%`, top: `${ty}%` }} />
          <span
            className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_1px_4px_rgba(16,24,40,0.25)]"
            style={{ left: `${tx}%`, top: `${ty}%`, background: onCur ? RED : "#98A2B3" }}
          />
          <div
            className="pointer-events-none absolute flex flex-col gap-0.5 rounded-[10px] bg-ink px-3 py-2 whitespace-nowrap text-white shadow-[0_8px_20px_-8px_rgba(16,24,40,0.5)]"
            style={{ left: `${bx}%`, top: `${ty}%`, transform: "translate(-50%, calc(-100% - 14px))" }}
          >
            <span className="text-[11px] text-line-3">
              {c.bucketName(ti)}
              {hi === null && onCur ? " · busiest" : ""}
            </span>
            <span className="text-[13px] font-bold">{onCur ? `${c.curV[ti]} ${c.noun}` : "Still to come"}</span>
            <span className="text-[11px] text-line-3">
              {c.prevName}: {ti < c.prevLen ? c.prevV[ti] : "no data"}
            </span>
          </div>
        </div>
        <div className="ml-[34px] flex">
          {Array.from({ length: c.N }, (_, i) => (
            <span
              key={i}
              className="min-w-0 flex-1 text-center text-[11px] whitespace-nowrap"
              style={{ color: i === ti ? RED : "#667085", fontWeight: i === ti ? 700 : 400 }}
            >
              {c.colLabel(i)}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

function GaugeCard({ data }: { data: Overview }) {
  const g = data.gauge;
  const len = Math.PI * 100;
  return (
    <section aria-labelledby="gauge-h" className="card flex min-w-0 flex-[1_1_280px] flex-col gap-3.5 p-[22px]">
      <CardHead id="gauge-h" title="Resolution rate" sub={`Share of alerts marked resolved · ${data.periodShort}`} />
      <div className="relative mt-2 w-full max-w-[260px] self-center">
        <svg viewBox="0 0 240 130" role="img" aria-label={`Resolution rate ${Math.round(g.rate * 100)} percent`} className="block h-auto w-full">
          <path d="M 20 120 A 100 100 0 0 1 220 120" fill="none" stroke="#F0F1F4" strokeWidth="20" strokeLinecap="round" />
          <path
            d="M 20 120 A 100 100 0 0 1 220 120"
            fill="none"
            stroke="#12B76A"
            strokeWidth="20"
            strokeLinecap="round"
            strokeDasharray={`${(len * g.rate).toFixed(1)} 400`}
          />
        </svg>
        <div className="absolute right-0 bottom-0 left-0 flex flex-col items-center gap-0.5">
          <span className="font-display text-4xl leading-none font-semibold">{g.pct}</span>
          <span className="text-xs text-muted">{g.delta}</span>
        </div>
      </div>
      <div className="mt-auto flex gap-2.5">
        {[
          ["Resolved", g.resolved, "#12B76A"],
          ["Still open", g.open, RED],
        ].map(([lb, n, c]) => (
          <div key={lb as string} className="flex flex-1 flex-col gap-1 rounded-xl bg-panel p-3">
            <span className="flex items-center gap-1.5 text-xs text-muted">
              <span className="size-2 rounded-full" style={{ background: c as string }} />
              {lb}
            </span>
            <span className="text-lg font-bold tabular-nums">{n}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function PriorityCard({ data, f, set }: { data: Overview; f: OverviewFilters; set: (p: Partial<OverviewFilters>) => void }) {
  const GRID = "grid grid-cols-[minmax(110px,1.2fr)_minmax(0,2fr)_44px_48px] gap-3";
  return (
    <section aria-labelledby="urg-h" className="card flex min-w-0 flex-[2_1_460px] flex-col gap-4 p-[22px]">
      <CardHead id="urg-h" title="Reports by priority" sub={data.urgSub}>
        <span className="text-xs text-muted">Click a level to filter</span>
      </CardHead>
      <div className="flex flex-wrap gap-2.5">
        {data.priorities.map((u) => {
          const on = f.urg === u.name;
          return (
            <button
              key={u.name}
              type="button"
              aria-pressed={on}
              title={`${u.name}: ${u.n} reports`}
              onClick={() => set({ urg: on ? "" : u.name })}
              className={`row-hover flex min-w-0 flex-col items-start gap-1.5 overflow-hidden rounded-xl border bg-white px-3.5 pt-3.5 text-left ${
                on ? "border-ink" : "border-line"
              }`}
              style={{ flex: `${1 + u.n} 1 120px`, opacity: f.urg && !on ? 0.45 : 1 }}
            >
              <span className="flex items-center gap-2 text-[13px] font-semibold text-ink-2">
                <span className="size-2.5 rounded-[3px]" style={{ background: u.c }} />
                {u.name}
              </span>
              <span className="flex items-baseline gap-1.5">
                <span className="font-display text-2xl font-semibold tabular-nums">{u.n}</span>
                <span className="text-xs text-muted">{u.pct}%</span>
              </span>
              <span className="-mx-3.5 mt-1.5 block h-1.5 self-stretch" style={{ background: u.c }} />
            </button>
          );
        })}
      </div>
      <div className="flex flex-col gap-0.5 overflow-x-auto">
        <div className={`${GRID} min-w-[420px] px-2 pb-1.5 text-[11px] font-semibold tracking-[0.04em] text-subtle`}>
          <span>CATEGORY</span>
          <span>SPLIT BY PRIORITY</span>
          <span className="text-right">COUNT</span>
          <span className="text-right">SHARE</span>
        </div>
        {data.categories.map((c) => {
          const on = f.cat === c.name;
          return (
            <button
              key={c.name}
              type="button"
              aria-pressed={on}
              title={c.title}
              onClick={() => set({ cat: on ? "" : c.name })}
              className={`${GRID} row-hover w-full min-w-[420px] items-center border-t border-row px-2 py-2.5 text-left`}
              style={{ background: on ? "#FDEDEE" : undefined, opacity: f.cat && !on ? 0.45 : 1 }}
            >
              <span className="text-[13px] font-semibold text-ink-2">{c.name}</span>
              <span className="flex h-2 overflow-hidden rounded bg-row">
                {c.segs.map((sg, i) => (
                  <span key={i} className="block h-full" style={{ width: `${sg.w}%`, background: sg.c }} />
                ))}
              </span>
              <span className="text-right text-[13px] font-bold tabular-nums">{c.total}</span>
              <span className="text-right text-xs text-muted tabular-nums">{c.share}</span>
            </button>
          );
        })}
      </div>
      {data.otherLine && (
        <div className="rounded-[10px] bg-panel px-3 py-2.5 text-xs leading-normal text-muted">
          <b className="text-ink-2">Typed under &quot;Other&quot;:</b> {data.otherLine}
        </div>
      )}
      <div className="flex flex-wrap gap-3 text-[11px] text-muted" aria-hidden="true">
        {URG.map((u) => (
          <span key={u.name} className="flex items-center gap-1.5">
            <span className="size-2 rounded-sm" style={{ background: u.c }} />
            {u.name}
          </span>
        ))}
      </div>
    </section>
  );
}

function WeekCard({ data }: { data: Overview }) {
  return (
    <section aria-labelledby="week-h" className="card flex min-w-0 flex-[1_1_280px] flex-col gap-4 p-[22px]">
      <CardHead id="week-h" title="Busiest days" sub={data.weekSub} />
      <div role="img" aria-label={data.weekAria} className="flex min-h-[200px] flex-1 items-end gap-2">
        {data.week.map((w) => (
          <div key={w.d} title={`${w.d}: ${w.n} incidents`} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
            <span className="text-xs font-bold" style={{ visibility: w.peak ? "visible" : "hidden" }}>
              {w.n}
            </span>
            <span
              className="block min-h-1.5 w-full max-w-9 rounded-[10px]"
              style={{ height: `${w.h}%`, background: w.peak ? RED : "#F0F1F4" }}
            />
            <span className="text-xs" style={{ fontWeight: w.peak ? 700 : 500, color: w.peak ? RED : "#475467" }}>
              {w.d}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function HeatMapCard({ data, basis, setBasis }: { data: Overview; basis: Basis; setBasis: (b: Basis) => void }) {
  const m = data.map;
  return (
    <section aria-labelledby="map-h" className="card flex min-w-0 flex-[2_1_560px] flex-col gap-4 p-[22px]">
      <CardHead id="map-h" title="Incident heat map" sub={m.caption}>
        {m.showBasis && (
          <Segmented<Basis>
            size="sm"
            value={basis}
            onChange={setBasis}
            options={[
              { id: "all", label: "All" },
              { id: "alerts", label: "Alerts" },
              { id: "reports", label: "Reports" },
            ]}
          />
        )}
      </CardHead>
      <div
        role="img"
        aria-label={m.aria}
        className="relative w-full overflow-hidden rounded-xl bg-row"
        style={{
          aspectRatio: `${MAP_COLS} / ${MAP_ROWS}`,
          backgroundImage: "linear-gradient(#E9ECF1 1px, transparent 1px), linear-gradient(90deg, #E9ECF1 1px, transparent 1px)",
          backgroundSize: "44px 44px",
        }}
      >
        <div
          className="absolute inset-0 grid blur-[9px]"
          style={{ gridTemplateColumns: `repeat(${MAP_COLS}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${MAP_ROWS}, minmax(0, 1fr))` }}
        >
          {m.cells.map((c, i) => (
            <div key={i} style={{ background: c }} />
          ))}
        </div>
        {m.regions.map((g) => (
          <span
            key={g.name}
            className="absolute -translate-x-1/2 -translate-y-1/2 text-[11px] font-bold tracking-[0.16em] whitespace-nowrap text-subtle"
            style={{ left: `${g.x}%`, top: `${g.y}%` }}
          >
            {g.name}
          </span>
        ))}
        {m.places.map((p) => (
          <span
            key={p.name}
            title={p.title}
            className="absolute flex -translate-x-1 -translate-y-1 items-center gap-[5px] text-xs font-semibold whitespace-nowrap [text-shadow:0_0_3px_#fff,0_0_3px_#fff,0_0_3px_#fff]"
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
          >
            <span className="size-[7px] flex-none rounded-full border-[1.5px] border-white bg-ink" />
            {p.name}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-muted">
          <span>Fewer</span>
          <span className="h-2 w-[120px] rounded bg-[linear-gradient(90deg,rgba(253,224,71,.55),#FB923C,#EA580C,#DE2A32,#8A1218)]" />
          <span>More incidents</span>
        </div>
        <span className="text-xs text-muted">{m.outsideLine}</span>
      </div>
    </section>
  );
}

function HotspotsCard({ data }: { data: Overview }) {
  return (
    <section aria-labelledby="hot-h" className="card flex min-w-0 flex-[1_1_300px] flex-col gap-3 p-[22px]">
      <CardHead id="hot-h" title="Hotspots" sub={`Areas with the most incidents · ${data.periodShort}`} />
      <ol className="m-0 flex list-none flex-col p-0">
        {data.hotspots.map((h, i) => (
          <li
            key={h.name + h.state}
            className={`grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-3 py-[11px] ${i ? "border-t border-row" : ""}`}
          >
            <span
              className={`flex size-7 items-center justify-center rounded-full text-xs font-bold ${
                i < 3 ? "bg-brand-soft text-brand" : "bg-canvas text-muted"
              }`}
            >
              {h.rank}
            </span>
            <span className="flex min-w-0 flex-col gap-1.5">
              <span className="truncate text-[13px] font-semibold">
                {h.name} <span className="font-normal text-muted">· {h.state}</span>
              </span>
              <span className="block h-1.5 overflow-hidden rounded-[3px] bg-row">
                <span className="block h-full rounded-[3px] bg-brand" style={{ width: `${h.w}%` }} />
              </span>
            </span>
            <span className="flex flex-col items-end gap-0.5">
              <span className="text-sm font-bold tabular-nums">{h.n}</span>
              <span className="text-[11px] text-muted tabular-nums">{h.d}</span>
            </span>
          </li>
        ))}
      </ol>
      {data.hotspots.length === 0 && <p className="my-2 text-[13px] text-muted">No incidents match these filters in this period.</p>}
      <span className="mt-auto text-xs text-muted">Change shown {data.cmp}.</span>
    </section>
  );
}

function OverviewSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-3.5">
        {[0, 1, 2, 3].map((i) => (
          <Sk key={i} className="h-[120px] flex-[1_1_210px] !rounded-2xl" />
        ))}
      </div>
      <div className="flex flex-wrap gap-4">
        <Sk className="h-[340px] flex-[2_1_560px] !rounded-2xl" />
        <Sk className="h-[340px] flex-[1_1_280px] !rounded-2xl" />
      </div>
      <div className="flex flex-wrap gap-4">
        <Sk className="h-[300px] flex-[2_1_460px] !rounded-2xl" />
        <Sk className="h-[300px] flex-[1_1_280px] !rounded-2xl" />
      </div>
    </div>
  );
}
