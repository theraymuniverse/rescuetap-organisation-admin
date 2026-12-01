"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon, PauseIcon, PlayIcon } from "@/components/icons";
import { EmptyState, ErrorState, Sk, usePageState } from "@/components/ui/page-state";
import { PageHeader, PiiToggle, Segmented, SearchBox, StatusPill, type StatusStyle } from "@/components/ui/controls";
import { useToast } from "@/components/ui/toast";
import { useDb } from "@/lib/api/db";
import { incidents as api } from "@/lib/api";
import { MAP_PLACES, OUTCOMES } from "@/lib/mock/incidents";
import { maskName, maskPhone } from "@/lib/format";
import type { Incident, IncidentStatus } from "@/lib/types";

const RED = "#DE2A32";
const PRIO_C: Record<string, string> = { Critical: "#8A1218", High: "#F97316", Medium: "#F5A30B", Low: "#12B76A" };
const AV = ["#DE2A32", "#B54708", "#067647", "#C4320A", "#6941C6", "#0E7090", "#475467", "#912018"];
const ST: Record<IncidentStatus, StatusStyle> = {
  new: { label: "New", bg: "#FEF3F2", fg: "#B42318", dot: "#DE2A32" },
  ack: { label: "In progress", bg: "#FFFAEB", fg: "#B54708", dot: "#F5A30B" },
  resolved: { label: "Resolved", bg: "#ECFDF3", fg: "#067647", dot: "#12B76A" },
};
const TL_C = { red: RED, amber: "#F5A30B", green: "#12B76A", gray: "#98A2B3" };

const isActive = (x: Incident) => x.status !== "resolved";
const titleOf = (x: Incident) => (x.type === "alert" ? "SOS alert" : `${x.cat === "Other" ? x.other || "Other" : x.cat} report`);

function wave(id: string): number[] {
  let s = 0;
  for (let i = 0; i < id.length; i++) s = (s * 31 + id.charCodeAt(i)) | 0;
  const out: number[] = [];
  for (let i = 0; i < 48; i++) {
    s = (s * 1103515245 + 12345) | 0;
    const r = ((s >>> 8) & 0xffff) / 65535;
    const env = Math.sin((Math.PI * (i + 1)) / 49);
    out.push(Math.round(18 + r * 70 * (0.45 + 0.55 * env)));
  }
  return out;
}
const secs = (d: string) => {
  const [m, s] = d.split(":");
  return Number(m) * 60 + Number(s);
};

type Tab = "active" | "resolved" | "all";
type TypeFilter = "all" | "alert" | "report";

export function EmergenciesPage() {
  const { view, retry, retrying } = usePageState();
  const list = useDb((s) => s.incidents);
  const hide = useDb((s) => s.hidePii);
  const [sel, setSel] = useState(list[0]?.id);
  const [tab, setTab] = useState<Tab>("active");
  const [type, setType] = useState<TypeFilter>("all");
  const [q, setQ] = useState("");

  const nActive = list.filter(isActive).length;
  const nNew = list.filter((x) => x.status === "new").length;
  const nResolved = list.filter((x) => x.status === "resolved").length;

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    let out = list.filter((x) => (tab === "all" ? true : tab === "active" ? isActive(x) : x.status === "resolved"));
    if (type !== "all") out = out.filter((x) => x.type === type);
    if (term) out = out.filter((x) => `${x.name} ${x.place} ${x.state} ${x.id} ${titleOf(x)}`.toLowerCase().includes(term));
    if (tab === "active") out = [...out].sort((a, b) => (a.status === b.status ? 0 : a.status === "new" ? -1 : 1));
    return out;
  }, [list, tab, type, q]);

  const header = (
    <PageHeader
      title="Emergencies"
      badge={view === "live" ? "Sample data" : undefined}
      subtitle={view === "live" ? "SOS alerts and reports from your members, newest first. New ones appear here instantly." : undefined}
      actions={
        view === "live" && (
          <>
            <PiiToggle />
            <button type="button" className="btn btn-g">
              <Icon name="download" size={17} />
              Export
            </button>
          </>
        )
      }
    />
  );

  if (view !== "live") {
    return (
      <>
        {header}
        {view === "loading" && (
          <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-3.5">
              {[0, 1, 2].map((i) => (
                <Sk key={i} className="h-[76px] flex-[1_1_200px] !rounded-2xl" />
              ))}
            </div>
            <div className="flex flex-wrap gap-4">
              <div className="flex flex-[1_1_340px] flex-col gap-2.5">
                <Sk className="h-[42px]" />
                {[0, 1, 2, 3].map((i) => (
                  <Sk key={i} className="h-24 !rounded-[14px]" />
                ))}
              </div>
              <Sk className="h-[640px] flex-[2_1_520px] !rounded-2xl" />
            </div>
          </div>
        )}
        {view === "empty" && (
          <EmptyState
            tone="ok"
            icon="checkCircle"
            title="All clear"
            body="No SOS alerts or reports yet. The moment a member raises one, it appears here with their live location, and every admin is notified."
          >
            <Link href="/members" className="btn btn-g">
              Check who can raise alerts
            </Link>
            <Link href="/settings?tab=notify" className="btn btn-g">
              Notification settings
            </Link>
          </EmptyState>
        )}
        {view === "error" && (
          <ErrorState
            title="Live updates are paused"
            body="We lost the connection to RescueTap and are trying to reconnect. New SOS alerts are still sent to every admin by SMS."
            onRetry={retry}
            retrying={retrying}
          />
        )}
      </>
    );
  }

  const selected = list.find((i) => i.id === sel) ?? list[0];
  const filtersDefault = tab === "active" && !q.trim() && type === "all";

  return (
    <>
      {header}
      <section aria-label="Right now" className="flex flex-wrap gap-3.5">
        <NowTile icon="alert" bg="#FDEDEE" fg={RED} label="Active now" value={nActive} />
        <NowTile icon="clock" bg="#FFFAEB" fg="#B54708" label="Waiting for acknowledgement" value={nNew} />
        <NowTile icon="checkCircle" bg="#ECFDF3" fg="#067647" label="Resolved this week" value={nResolved} />
      </section>

      <div className="flex flex-wrap items-start gap-4">
        <section aria-label="Incidents" className="card flex min-w-0 flex-[1_1_340px] flex-col gap-3.5 p-[18px]">
          <Segmented<Tab>
            stretch
            highlightActiveCount
            value={tab}
            onChange={setTab}
            options={[
              { id: "active", label: "Active", count: nActive },
              { id: "resolved", label: "Resolved", count: nResolved },
              { id: "all", label: "All", count: list.length },
            ]}
          />
          <div className="flex flex-wrap gap-2">
            <SearchBox value={q} onChange={setQ} placeholder="Name, area or ID" label="Search incidents" className="!h-[38px] flex-[1_1_180px]" />
            <div className="flex gap-1">
              {(
                [
                  ["all", "All"],
                  ["alert", "SOS"],
                  ["report", "Reports"],
                ] as const
              ).map(([id, lb]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={type === id}
                  onClick={() => setType(id)}
                  className={`h-[38px] rounded-[10px] border px-3 text-xs font-semibold ${
                    type === id ? "border-brand-line bg-brand-soft text-brand" : "border-line bg-white text-ink-2"
                  }`}
                >
                  {lb}
                </button>
              ))}
            </div>
          </div>
          <div className="flex max-h-[980px] flex-col gap-2 overflow-y-auto pr-0.5">
            {shown.map((x) => (
              <IncidentRow key={x.id} x={x} hide={hide} selected={x.id === selected?.id} onPick={() => setSel(x.id)} />
            ))}
            {shown.length === 0 && (
              <div className="flex flex-col items-center gap-1.5 px-3 py-8 text-center">
                <span className="flex size-11 items-center justify-center rounded-full bg-ok-soft text-ok-ink">
                  <Icon name="checkCircle" size={20} />
                </span>
                <span className="text-sm font-semibold">{filtersDefault ? "No active emergencies" : "Nothing matches"}</span>
                <span className="text-[13px] text-muted">
                  {filtersDefault ? "Everyone is safe right now. New alerts appear here instantly." : "Try another search or filter."}
                </span>
              </div>
            )}
          </div>
        </section>

        {selected && <IncidentDetail key={selected.id} x={selected} all={list} hide={hide} />}
      </div>
    </>
  );
}

function NowTile({ icon, bg, fg, label, value }: { icon: "alert" | "clock" | "checkCircle"; bg: string; fg: string; label: string; value: number }) {
  return (
    <div className="card flex flex-[1_1_200px] items-center gap-3.5 px-[18px] py-4">
      <span className="flex size-[42px] flex-none items-center justify-center rounded-xl" style={{ background: bg, color: fg }}>
        <Icon name={icon} size={20} />
      </span>
      <div className="flex flex-col gap-0.5">
        <span className="text-[13px] text-muted">{label}</span>
        <span className="font-display text-2xl font-semibold">{value}</span>
      </div>
    </div>
  );
}

function IncidentRow({ x, hide, selected, onPick }: { x: Incident; hide: boolean; selected: boolean; onPick: () => void }) {
  const live = isActive(x);
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onPick}
      className={`flex w-full gap-3 rounded-[14px] border p-3.5 text-left ${
        selected ? "border-brand bg-brand-tint" : "border-line bg-white hover:border-line-3"
      }`}
    >
      <span
        className="flex size-10 flex-none items-center justify-center rounded-xl"
        style={{ background: live ? "#FDEDEE" : "#F4F5F7", color: live ? RED : "#475467" }}
      >
        <Icon name={x.type === "alert" ? "siren" : "file"} size={19} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-bold">{titleOf(x)}</span>
          <span className={`flex-none text-xs ${x.status === "new" ? "font-bold text-danger-ink" : "font-medium text-subtle"}`}>{x.ago}</span>
        </span>
        <span className="truncate text-[13px] text-muted">
          {hide ? maskName(x.name) : x.name} · {x.place}, {x.state}
        </span>
        <span className="flex flex-wrap items-center gap-1.5">
          <StatusPill st={ST[x.status]} />
          {x.prio && (
            <span className="flex h-[22px] items-center gap-[5px] rounded-full bg-canvas px-2 text-[11px] font-semibold text-ink-2">
              <span className="size-2 rounded-sm" style={{ background: PRIO_C[x.prio] }} />
              {x.prio}
            </span>
          )}
          {x.voice && (
            <span className="flex h-[22px] items-center gap-1 rounded-full bg-canvas px-2 text-[11px] font-semibold text-ink-2">
              <Icon name="mic" size={12} strokeWidth={2.2} />
              {x.voice}
            </span>
          )}
        </span>
      </span>
    </button>
  );
}

function IncidentDetail({ x, all, hide }: { x: Incident; all: Incident[]; hide: boolean }) {
  const toast = useToast();
  const [resolving, setResolving] = useState(false);
  const [outcome, setOutcome] = useState("");
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);

  const st = ST[x.status];
  const live = isActive(x);
  const idx = all.findIndex((i) => i.id === x.id);
  const name = hide ? maskName(x.name) : x.name;
  const title = titleOf(x);

  // local map around the incident
  const hw = 0.2;
  const hh = 0.085;
  const mx = (lon: number) => ((lon - (x.lon - hw)) / (2 * hw)) * 100;
  const my = (lat: number) => ((x.lat + hh - lat) / (2 * hh)) * 100;
  const inBox = (lon: number, lat: number) => {
    const a = mx(lon);
    const b = my(lat);
    return a > 4 && a < 96 && b > 8 && b < 92;
  };
  const labels = MAP_PLACES.filter((l) => inBox(l[1], l[2]) && Math.abs(mx(l[1]) - 50) + Math.abs(my(l[2]) - 50) > 14);
  const dots = all.filter((o) => o.id !== x.id && inBox(o.lon, o.lat));

  const run = async (fn: () => Promise<void>, t: string, body: string, tone: "ok" | "warn" = "ok") => {
    setBusy(true);
    await fn();
    setBusy(false);
    toast(t, body, tone);
  };

  const raised = `${x.type === "alert" ? "SOS raised " : "Report submitted "}${
    x.date === "Today" || x.date === "Yesterday" ? x.date.toLowerCase() : "on " + x.date
  } at ${x.time}${x.mins ? " · " + x.ago : ""}`;

  return (
    <section aria-label="Incident details" className="card flex min-w-0 flex-[2_1_520px] flex-col overflow-hidden">
      <div
        className="relative min-h-[220px] w-full overflow-hidden bg-[#EEF1F5]"
        style={{
          aspectRatio: "16 / 6.5",
          backgroundImage: "linear-gradient(#E5E9EF 1px, transparent 1px), linear-gradient(90deg, #E5E9EF 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      >
        <svg viewBox="0 0 1600 650" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full">
          <path d="M-20 470 C 300 430, 520 360, 800 330 S 1300 250, 1640 180" fill="none" stroke="#D5DBE3" strokeWidth="22" />
          <path d="M-20 470 C 300 430, 520 360, 800 330 S 1300 250, 1640 180" fill="none" stroke="#FFFFFF" strokeWidth="14" />
          <path d="M620 -20 C 660 180, 760 260, 800 330 S 900 520, 980 680" fill="none" stroke="#D5DBE3" strokeWidth="16" />
          <path d="M620 -20 C 660 180, 760 260, 800 330 S 900 520, 980 680" fill="none" stroke="#FFFFFF" strokeWidth="9" />
          <path d="M200 -20 C 260 200, 300 420, 260 680" fill="none" stroke="#FFFFFF" strokeWidth="7" />
          <path d="M1180 -20 C 1150 220, 1240 420, 1320 680" fill="none" stroke="#FFFFFF" strokeWidth="7" />
        </svg>
        {labels.map((l) => (
          <span
            key={l[0]}
            className="absolute -translate-x-1/2 -translate-y-1/2 text-xs font-semibold whitespace-nowrap text-muted [text-shadow:0_0_3px_#fff,0_0_3px_#fff]"
            style={{ left: `${mx(l[1])}%`, top: `${my(l[2])}%` }}
          >
            {l[0]}
          </span>
        ))}
        {dots.map((o) => (
          <span
            key={o.id}
            title={`${titleOf(o)} · ${o.ago}`}
            className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_1px_3px_rgba(16,24,40,0.3)]"
            style={{ left: `${mx(o.lon)}%`, top: `${my(o.lat)}%`, background: isActive(o) ? RED : "#98A2B3" }}
          />
        ))}
        {live && (
          <span className="ring-pulse absolute top-1/2 left-1/2 size-[120px] rounded-full border-2 border-brand/40 bg-brand/[0.18]" />
        )}
        <span className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-full flex-col items-center">
          <span className="flex items-center gap-1.5 rounded-[10px] bg-ink px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-white shadow-[0_6px_16px_-6px_rgba(16,24,40,0.5)]">
            {x.place}
          </span>
          <svg width="28" height="36" viewBox="0 0 28 36" aria-hidden="true" className="mt-1">
            <path d="M14 0C6.3 0 0 6.2 0 13.9 0 24.3 14 36 14 36s14-11.7 14-22.1C28 6.2 21.7 0 14 0Z" fill={live ? RED : "#667085"} />
            <circle cx="14" cy="14" r="5.5" fill="#FFFFFF" />
          </svg>
        </span>
        <span className="absolute bottom-3.5 left-3.5 flex h-[30px] items-center gap-1.5 rounded-[9px] bg-white px-2.5 text-xs font-semibold text-ink-2 shadow-[0_2px_6px_rgba(16,24,40,0.12)]">
          <Icon name="target" size={14} />
          Accuracy {x.acc}
        </span>
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${x.lat},${x.lon}`}
          target="_blank"
          rel="noreferrer"
          className="absolute right-3.5 bottom-3.5 flex h-[34px] items-center gap-1.5 rounded-[10px] bg-white px-3 text-xs font-bold text-ink no-underline shadow-[0_2px_6px_rgba(16,24,40,0.12)] hover:text-ink"
        >
          <Icon name="navigation" size={14} />
          Get directions
        </a>
      </div>

      <div className="flex flex-col gap-5 p-[22px]">
        <div className="flex flex-wrap items-start justify-between gap-3.5">
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill st={st} size="md" />
              {x.prio && (
                <span className="flex h-6 items-center gap-[5px] rounded-full bg-canvas px-[9px] text-xs font-semibold text-ink-2">
                  <span className="size-2 rounded-sm" style={{ background: PRIO_C[x.prio] }} />
                  {x.prio} priority
                </span>
              )}
              <span className="text-xs text-subtle">{x.id}</span>
            </div>
            <h2 className="m-0 font-display text-[22px] font-semibold">{title}</h2>
            <span className="text-[13px] text-muted">{raised}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={hide ? undefined : `tel:${x.phone.replace(/\s/g, "")}`} className="btn btn-g">
              <Icon name="phone" size={16} />
              Call {hide ? "reporter" : x.name.split(" ")[0]}
            </a>
            {x.status === "new" && (
              <button
                type="button"
                className="btn btn-p btn-shadow !font-bold"
                disabled={busy}
                onClick={() => run(() => api.acknowledge(x.id), "Acknowledged", `${title} · ${name} has been told help is on the way`)}
              >
                <Icon name="check" size={16} strokeWidth={2.4} />
                Acknowledge
              </button>
            )}
            {x.status === "ack" && !resolving && (
              <button type="button" className="btn btn-ok !font-bold" onClick={() => setResolving(true)}>
                <Icon name="checkCircle" size={16} />
                Mark resolved
              </button>
            )}
            {x.status === "resolved" && (
              <button
                type="button"
                className="btn btn-g"
                disabled={busy}
                onClick={() => run(() => api.reopen(x.id), "Incident reopened", `${title} is back in Active`, "warn")}
              >
                <Icon name="rotate" size={16} />
                Reopen
              </button>
            )}
          </div>
        </div>

        {x.status === "new" && (
          <div className="flex items-center gap-2.5 rounded-xl bg-danger-soft px-3.5 py-3 text-[13px] font-semibold text-[#912018]">
            <span className="pulse-dot size-2 flex-none rounded-full bg-brand" />
            Waiting {x.mins ?? 0} min for someone to acknowledge. The reporter can see when you do.
          </div>
        )}

        {resolving && x.status === "ack" && (
          <div className="flex flex-col gap-3 rounded-[14px] border border-[#ABEFC6] bg-[#F6FEF9] p-4">
            <span className="text-sm font-bold">How was this resolved?</span>
            <div className="flex flex-wrap gap-2">
              {OUTCOMES.map((o) => (
                <button
                  key={o}
                  type="button"
                  aria-pressed={outcome === o}
                  onClick={() => setOutcome(o)}
                  className={`h-[34px] rounded-full border px-3 text-xs font-semibold ${
                    outcome === o ? "border-ok-strong bg-ok-strong text-white" : "border-line-3 bg-white text-ink-2"
                  }`}
                >
                  {o}
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="btn btn-g !h-[38px] !rounded-[10px]"
                onClick={() => {
                  setResolving(false);
                  setOutcome("");
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-ok !h-[38px] !rounded-[10px] !font-bold"
                disabled={!outcome || busy}
                onClick={async () => {
                  const o = outcome;
                  await run(() => api.resolve(x.id, o), "Marked resolved", `${title} · ${o}`);
                  setResolving(false);
                  setOutcome("");
                }}
              >
                Confirm resolved
              </button>
            </div>
          </div>
        )}

        {x.status === "resolved" && (
          <div className="flex items-center gap-2.5 rounded-xl bg-ok-soft px-3.5 py-3 text-[13px] font-semibold text-ok-ink">
            <Icon name="checkCircle" size={16} />
            Resolved · {x.outcome || "Closed"}
          </div>
        )}

        <div className="flex flex-wrap gap-3.5">
          <div className="flex flex-[1_1_240px] flex-col gap-3 rounded-[14px] bg-panel p-4">
            <span className="eyebrow">Raised by</span>
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex size-[42px] flex-none items-center justify-center rounded-full text-sm font-bold text-white"
                style={{ background: hide ? "#98A2B3" : AV[idx % AV.length] }}
              >
                {hide ? "••" : x.name.split(" ").map((w) => w[0]).join("")}
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-bold">{name}</span>
                <span className="text-[13px] text-muted">{hide ? maskPhone(x.phone) : x.phone}</span>
              </div>
            </div>
            <span className="text-xs text-muted">{x.device}</span>
          </div>
          <div className="flex flex-[1_1_240px] flex-col gap-3 rounded-[14px] bg-panel p-4">
            <span className="eyebrow">Location</span>
            <span className="text-sm leading-snug font-bold">{x.address}</span>
            <span className="text-[13px] text-muted">
              {x.place}, {x.state}
            </span>
            <span className="text-xs text-muted tabular-nums">
              {x.lat.toFixed(4)}° N, {x.lon.toFixed(4)}° E · accuracy {x.acc}
            </span>
          </div>
        </div>

        {x.voice && (
          <div className="flex flex-col gap-2.5">
            <span className="eyebrow">Voice note</span>
            <div className="flex items-center gap-3.5 rounded-[14px] border border-line px-3.5 py-3">
              <button
                type="button"
                onClick={() => setPlaying(!playing)}
                aria-label={playing ? "Pause voice note" : "Play voice note"}
                className="flex size-11 flex-none items-center justify-center rounded-full bg-brand text-white"
              >
                {playing ? <PauseIcon /> : <PlayIcon />}
              </button>
              <Waveform id={x.id} playing={playing} dur={secs(x.voice)} onEnd={() => setPlaying(false)} />
              <span className="text-[13px] font-semibold text-ink-2 tabular-nums">{x.voice}</span>
              <button type="button" aria-label="Download voice note" className="btn btn-g size-9 flex-none !rounded-[10px] !p-0">
                <Icon name="download" size={16} />
              </button>
            </div>
          </div>
        )}

        {x.desc && (
          <div className="flex flex-col gap-2.5">
            <span className="eyebrow">What happened</span>
            <p className="m-0 text-sm leading-relaxed text-ink-2">{x.desc}</p>
            {!!x.photos && (
              <div className="flex flex-wrap gap-2.5">
                {Array.from({ length: x.photos }, (_, i) => (
                  <span
                    key={i}
                    className="flex h-[84px] w-[120px] flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line-3 bg-row text-[11px] font-semibold text-subtle"
                  >
                    <Icon name="image" />
                    Photo {i + 1}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col gap-3">
          <span className="eyebrow">Timeline</span>
          <ol className="m-0 flex list-none flex-col p-0">
            {x.tl.map((e, i) => (
              <li key={i} className="grid grid-cols-[52px_16px_minmax(0,1fr)] items-stretch gap-2.5">
                <span className="pt-px text-xs font-semibold text-muted tabular-nums">{e[0]}</span>
                <span className="flex flex-col items-center">
                  <span className="mt-[3px] size-2.5 flex-none rounded-full" style={{ background: TL_C[e[2]] }} />
                  <span className="min-h-[18px] w-0.5 flex-1" style={{ background: i === x.tl.length - 1 ? "transparent" : "#ECEEF2" }} />
                </span>
                <span className="pb-4 text-[13px] leading-[1.45] text-ink-2">{e[1]}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Waveform({ id, playing, dur, onEnd }: { id: string; playing: boolean; dur: number; onEnd: () => void }) {
  const bars = useMemo(() => wave(id), [id]);
  return (
    <div className="relative h-9 min-w-0 flex-1">
      <div className="absolute inset-0 flex items-center gap-0.5">
        {bars.map((h, i) => (
          <span key={i} className="min-w-0.5 flex-1 rounded-sm bg-line-3" style={{ height: `${h}%` }} />
        ))}
      </div>
      <div
        key={playing ? "on" : "off"}
        onAnimationEnd={onEnd}
        className="absolute inset-0 flex items-center gap-0.5"
        style={{ clipPath: "inset(0 100% 0 0)", animation: playing ? `rtplay ${dur}s linear forwards` : "none" }}
      >
        {bars.map((h, i) => (
          <span key={i} className="min-w-0.5 flex-1 rounded-sm bg-brand" style={{ height: `${h}%` }} />
        ))}
      </div>
    </div>
  );
}
