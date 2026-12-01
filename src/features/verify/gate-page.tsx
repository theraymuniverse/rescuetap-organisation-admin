"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon, LogoMark } from "@/components/icons";
import { Segmented } from "@/components/ui/controls";
import { useToast } from "@/components/ui/toast";
import { useDb } from "@/lib/api/db";
import { gate, passes, type GateResult } from "@/lib/api";
import { ADMIN_NAME } from "@/lib/mock/incidents";
import { initials } from "@/lib/format";

type Mode = "scan" | "code";
type Cam = "off" | "starting" | "on" | "blocked";
type Done = null | { kind: "in" | "out" | "log" | "deny"; at: string };

interface Look {
  border: string;
  bg: string;
  fg: string;
  iconBg: string;
  icon: "good" | "warn" | "bad";
  title: string;
  sub: string;
  actions: ("in" | "out" | "log" | "alert" | "deny")[];
  showNext: boolean;
  nextLabel?: string;
}

const GOOD = { border: "#ABEFC6", bg: "#ECFDF3", fg: "#054F31", iconBg: "#079455", icon: "good" as const };
const WARN = { border: "#FEDF89", bg: "#FFFAEB", fg: "#7A2E0E", iconBg: "#DC6803", icon: "warn" as const };
const NEUTRAL = { border: "#ECEEF2", bg: "#F9FAFB", fg: "#101828", iconBg: "#475467" };

function describe(r: GateResult, done: Done): { look: Look; name?: string; kind?: string; facts?: [string, string][] } {
  if (r.kind === "notfound") {
    return {
      look: {
        border: "#FECDCA", bg: "#FEF3F2", fg: "#912018", iconBg: "#D92D20", icon: "bad",
        title: "No pass found",
        sub: `Nothing matches ${r.code}. Check the code, or call the host before letting them in.`,
        actions: done ? [] : ["deny"], showNext: true, nextLabel: "Try another code",
      },
    };
  }

  let name: string, kind: string, facts: [string, string][], base: Look;
  if (r.kind === "pass") {
    const p = r.pass;
    name = p.name;
    kind = "Visitor";
    const valid = p.recurring ? `Weekdays, ${p.start} – ${p.end} (recurring)` : `${p.date}, ${p.start} – ${p.end}`;
    const expired = p.when === "past" || p.status === "out";
    facts = expired
      ? [["Purpose", p.purpose], ["Was valid", valid], ["Last used", p.outAt ? `${p.date}, checked out ${p.outAt}` : "Never used"]]
      : [
          ["Purpose", p.purpose],
          ["Valid", valid],
          ...(p.inAt && (p.status === "in" || p.status === "overdue") ? ([["Checked in", `Today at ${p.inAt}`]] as [string, string][]) : []),
          ["Vehicle", p.plate],
          ["Created by", `${ADMIN_NAME} admin`],
        ];
    if (p.status === "cancelled")
      base = { ...WARN, icon: "bad", title: "Pass was cancelled", sub: "The host withdrew this pass. Ask them to create a new one.", actions: ["deny"], showNext: true };
    else if (p.status === "in" || p.status === "overdue")
      base = { ...WARN, title: p.status === "overdue" ? "On site and overdue" : "Already on site", sub: `Checked in at ${p.inAt}. Are they leaving?`, actions: ["out"], showNext: false };
    else if (expired)
      base = { ...WARN, title: "Pass has expired", sub: "This pass isn’t valid today. Ask the host to create a new one.", actions: ["deny"], showNext: true };
    else if (p.when === "upcoming")
      base = { ...WARN, title: "Not valid yet", sub: `This pass is for ${p.date}, ${p.start} – ${p.end}.`, actions: ["deny"], showNext: true };
    else base = { ...GOOD, title: "Valid pass", sub: "You can let them in.", actions: ["in", "deny"], showNext: false };
  } else {
    const d = r.driver;
    name = `${d.first} ${d.last}`;
    kind = "Registered driver";
    const bl = d.status === "blacklisted";
    facts = [
      ["Vehicle", `${d.vehicle} ${d.year}`],
      ["Plate", d.plate],
      ...(bl
        ? ([["Reason", d.reason || "No reason given"], ["Blacklisted", `${d.blockedOn} by ${ADMIN_NAME} admin`]] as [string, string][])
        : ([["Driver type", d.type], ["Registered", d.added]] as [string, string][])),
    ];
    base = bl
      ? { border: "#B42318", bg: "#912018", fg: "#FFFFFF", iconBg: "#B42318", icon: "bad", title: "Do not admit", sub: "This driver is blacklisted by your organization.", actions: ["alert", "deny"], showNext: false }
      : { ...GOOD, title: "Registered driver", sub: "Check the plate matches, then log the entry.", actions: ["log", "deny"], showNext: false };
  }

  if (done) {
    const map: Record<NonNullable<Done>["kind"], Look> = {
      in: { ...GOOD, title: "Checked in", sub: `${name} was let in at ${done.at}. Their host has been told.`, actions: [], showNext: true },
      out: { ...NEUTRAL, icon: "good", title: "Checked out", sub: `${name} left at ${done.at}.`, actions: [], showNext: true },
      log: { ...GOOD, title: "Entry logged", sub: `${name} drove in at ${done.at}.`, actions: [], showNext: true },
      deny: { ...NEUTRAL, icon: "bad", title: "Entry denied", sub: `Logged at ${done.at}. Admins can see this in the visitor log.`, actions: [], showNext: true },
    };
    base = map[done.kind];
  }
  return { look: base, name, kind, facts };
}

const DEMO: [string, string][] = [
  ["BH-0007", "valid"],
  ["BH-0003", "on site"],
  ["BH-0001", "expired"],
  ["RT-DRV-0004", "blacklisted"],
  ["RT-DRV-0001", "driver"],
  ["BH-9999", "not found"],
];

interface Detector {
  detect(src: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}

export function GatePage({ forced }: { forced?: string }) {
  const toast = useToast();
  const log = useDb((s) => s.gateLog);
  const [mode, setMode] = useState<Mode>("scan");
  const [cam, setCam] = useState<Cam>(forced === "blocked" ? "blocked" : "off");
  const [front, setFront] = useState(false);
  const [online, setOnline] = useState(forced !== "offline");
  const [code, setCode] = useState("");
  const [codeErr, setCodeErr] = useState(false);
  const [phase, setPhase] = useState<"idle" | "checking" | "result">("idle");
  const [res, setRes] = useState<GateResult | null>(null);
  const [done, setDone] = useState<Done>(null);
  const [alerted, setAlerted] = useState(false);
  const [hasVideo, setHasVideo] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    if (forced === "offline") return;
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    setOnline(navigator.onLine);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, [forced]);

  const check = useCallback(async (raw: string) => {
    const c = raw.trim().toUpperCase();
    if (!c) {
      setCodeErr(true);
      return;
    }
    setCode(c);
    setCodeErr(false);
    setPhase("checking");
    setRes(null);
    setDone(null);
    setAlerted(false);
    const r = await gate.verify(c);
    setRes(r);
    setPhase("result");
  }, []);

  const stopCam = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setHasVideo(false);
    setCam((c) => (c === "blocked" ? c : "off"));
  }, []);

  const startCam = useCallback(
    async (useFront = front) => {
      if (forced === "blocked") return setCam("blocked");
      stream.current?.getTracks().forEach((t) => t.stop());
      if (!navigator.mediaDevices?.getUserMedia) {
        // No camera API (e.g. insecure origin): fall back to the demo viewfinder.
        setCam("on");
        return;
      }
      setCam("starting");
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: useFront ? "user" : "environment" }, audio: false });
        stream.current = s;
        setCam("on");
        setHasVideo(true);
        requestAnimationFrame(() => {
          if (video.current) {
            video.current.srcObject = s;
            video.current.play().catch(() => {});
          }
        });
      } catch {
        setCam("blocked");
      }
    },
    [front, forced],
  );

  useEffect(() => () => stream.current?.getTracks().forEach((t) => t.stop()), []);

  // Real QR decoding where the browser supports BarcodeDetector.
  useEffect(() => {
    if (!hasVideo || !("BarcodeDetector" in window)) return;
    const Ctor = (window as unknown as { BarcodeDetector: new (o: { formats: string[] }) => Detector }).BarcodeDetector;
    const det = new Ctor({ formats: ["qr_code"] });
    let stop = false;
    const tick = async () => {
      if (stop) return;
      if (video.current && video.current.readyState >= 2 && phaseRef.current === "idle") {
        try {
          const found = await det.detect(video.current);
          if (found[0]?.rawValue) check(found[0].rawValue);
        } catch {
          /* frame not ready */
        }
      }
      setTimeout(tick, 400);
    };
    tick();
    return () => {
      stop = true;
    };
  }, [hasVideo, check]);

  const reset = () => {
    setPhase("idle");
    setRes(null);
    setDone(null);
    setCode("");
    setAlerted(false);
  };

  const d = res ? describe(res, done) : null;
  const name = d?.name ?? "";

  const finish = async (kind: NonNullable<Done>["kind"]) => {
    if (!res) return;
    let at: string;
    if (kind === "in" && res.kind === "pass") {
      at = await passes.checkIn(res.code, "at the main gate");
      gate.log(`${name} checked in · ${res.code}`, "#12B76A");
      toast("Checked in", `${name} · ${res.code}`);
    } else if (kind === "out" && res.kind === "pass") {
      at = await passes.checkOut(res.code, "at the main gate");
      gate.log(`${name} checked out · ${res.code}`, "#98A2B3");
      toast("Checked out", `${name} · ${res.code}`);
    } else if (kind === "log") {
      at = gate.log(`${name} drove in · ${res.code}`, "#12B76A");
      toast("Entry logged", `${name} · ${res.code}`);
    } else {
      at = gate.log(`Denied entry · ${res.kind === "notfound" ? "unknown code " : name + " · "}${res.code}`, "#F04438");
    }
    setDone({ kind, at });
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-white px-[clamp(16px,3vw,32px)] py-3.5">
        <div className="flex items-center gap-3">
          <LogoMark size={32} />
          <div className="flex flex-col">
            <span className="font-display text-[17px] font-semibold">Gate mode</span>
            <span className="text-xs text-muted">{ADMIN_NAME} · Main gate</span>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-[30px] items-center gap-1.5 rounded-full px-2.5 text-xs font-bold"
            style={{ background: online ? "#ECFDF3" : "#FFFAEB", color: online ? "#067647" : "#B54708" }}
          >
            <span className="size-[7px] rounded-full" style={{ background: online ? "#12B76A" : "#F5A30B" }} />
            {online ? "Online" : "Offline"}
          </span>
          <Link href="/visitors" className="btn btn-g !h-[34px] !rounded-[10px] !px-3 !text-xs">
            <Icon name="chevronLeft" size={15} />
            Exit gate mode
          </Link>
        </div>
      </header>

      {!online && (
        <div role="status" className="flex items-center gap-2.5 border-b border-[#FEDF89] bg-warn-soft px-[clamp(16px,3vw,32px)] py-3 text-[13px] font-semibold text-[#93370D]">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 20h.01" />
            <path d="M8.5 16.43a5 5 0 0 1 7 0" />
            <path d="M2 2l20 20" />
            <path d="M5 12.86a10 10 0 0 1 5.17-2.69" />
            <path d="M19 12.86a10 10 0 0 0-2.3-1.55" />
          </svg>
          You&apos;re offline. Passes seen in the last 24 hours can still be checked. Check-ins will sync when you&apos;re back online.
        </div>
      )}

      <main className="mx-auto box-border flex w-full max-w-[1200px] flex-wrap items-start gap-5 px-[clamp(16px,3vw,32px)] pt-6 pb-12">
        <section aria-label="Scan or enter a code" className="flex min-w-0 flex-[1_1_460px] flex-col gap-[18px] rounded-[20px] border border-line bg-white p-[22px]">
          <Segmented<Mode>
            stretch
            size="lg"
            value={mode}
            onChange={setMode}
            options={[
              { id: "scan", label: "Scan QR" },
              { id: "code", label: "Enter code" },
            ]}
          />

          {mode === "scan" && (
            <div className="flex flex-col gap-3.5">
              <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl bg-ink">
                {(cam === "on" || cam === "starting") && (
                  <>
                    {hasVideo ? (
                      <video ref={video} muted playsInline className="absolute inset-0 size-full object-cover" style={{ transform: front ? "scaleX(-1)" : undefined }} />
                    ) : (
                      <div className="absolute inset-0 bg-[radial-gradient(circle_at_40%_35%,#344054,#101828_70%)]" />
                    )}
                    <div className="relative aspect-square w-[56%]">
                      <span className="absolute top-0 left-0 size-9 rounded-tl-[10px] border-t-4 border-l-4 border-white" />
                      <span className="absolute top-0 right-0 size-9 rounded-tr-[10px] border-t-4 border-r-4 border-white" />
                      <span className="absolute bottom-0 left-0 size-9 rounded-bl-[10px] border-b-4 border-l-4 border-white" />
                      <span className="absolute right-0 bottom-0 size-9 rounded-br-[10px] border-r-4 border-b-4 border-white" />
                      <span className="absolute right-[6%] left-[6%] h-0.5 bg-brand shadow-[0_0_12px_2px_rgba(222,42,50,0.8)] [animation:scan_2.2s_ease-in-out_infinite]" />
                    </div>
                    <span className="absolute right-0 bottom-3.5 left-0 text-center text-[13px] font-semibold text-white">
                      {cam === "starting" ? "Starting camera…" : "Hold the QR code inside the frame"}
                    </span>
                  </>
                )}
                {cam === "off" && (
                  <div className="flex flex-col items-center gap-2.5 p-4 text-center text-line-3">
                    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                      <circle cx="12" cy="13" r="3" />
                    </svg>
                    <span className="text-sm font-semibold text-white">Camera is off</span>
                    <span className="text-[13px]">Turn it on to scan visitor passes and driver QR codes.</span>
                  </div>
                )}
                {cam === "blocked" && (
                  <div role="alert" className="flex max-w-[340px] flex-col items-center gap-2.5 p-4 text-center text-line-3">
                    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#FDA29B" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M2 2l20 20" />
                      <path d="M7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16" />
                      <path d="M9.5 4h5L17 7h3a2 2 0 0 1 2 2v7.5" />
                    </svg>
                    <span className="text-sm font-semibold text-white">Camera access is blocked</span>
                    <span className="text-[13px] leading-normal">Allow camera access for this site in your browser settings, or type the code instead.</span>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2.5">
                {cam === "off" && (
                  <button type="button" className="btn btn-p !h-12 flex-1 !text-sm !font-bold" onClick={() => startCam()}>
                    Turn on camera
                  </button>
                )}
                {cam === "on" && (
                  <>
                    <button type="button" className="btn btn-p !h-12 flex-1 !text-sm !font-bold" onClick={() => check("BH-0007")}>
                      Simulate a scan (demo)
                    </button>
                    <button type="button" className="btn btn-g !h-12 !text-sm !font-bold" onClick={stopCam}>
                      Turn off
                    </button>
                    <button
                      type="button"
                      className="btn btn-g !h-12 !text-sm !font-bold"
                      onClick={() => {
                        const f = !front;
                        setFront(f);
                        if (hasVideo) startCam(f);
                      }}
                    >
                      {front ? "Use back camera" : "Use front camera"}
                    </button>
                  </>
                )}
                {cam === "blocked" && (
                  <button type="button" className="btn btn-p !h-12 flex-1 !text-sm !font-bold" onClick={() => setMode("code")}>
                    Enter code instead
                  </button>
                )}
              </div>
            </div>
          )}

          {mode === "code" && (
            <form
              className="flex flex-col gap-3.5"
              onSubmit={(e) => {
                e.preventDefault();
                check(code);
              }}
            >
              <label className="flex flex-col gap-2 text-sm font-semibold text-ink-2">
                Pass code or driver code
                <input
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.toUpperCase());
                    setCodeErr(false);
                  }}
                  placeholder="e.g. BH-0007"
                  autoCapitalize="characters"
                  aria-invalid={codeErr}
                  className="h-16 w-full rounded-[14px] border px-[18px] font-display text-[26px] font-bold tracking-[0.08em] text-ink outline-none focus:border-brand"
                  style={{ borderColor: codeErr ? "#F04438" : "#D0D5DD" }}
                />
                {codeErr && <span className="text-xs font-medium text-danger-ink">Enter a code first. It&apos;s on the visitor&apos;s pass, like BH-0007.</span>}
              </label>
              <button type="submit" className="btn btn-p !h-12 w-full !text-sm !font-bold">
                Verify code
              </button>
              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-muted">Demo codes</span>
                <div className="flex flex-wrap gap-2">
                  {DEMO.map(([c, hint]) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => check(c)}
                      className="h-8 rounded-full border border-line-2 bg-white px-3 text-xs font-semibold text-ink-2 hover:bg-canvas"
                    >
                      {c} <span className="font-normal text-muted">· {hint}</span>
                    </button>
                  ))}
                </div>
              </div>
            </form>
          )}
        </section>

        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-5">
          <section
            aria-live="polite"
            aria-label="Result"
            className="flex flex-col overflow-hidden rounded-[20px] border bg-white"
            style={{ borderColor: d?.look.border ?? "#ECEEF2" }}
          >
            {phase === "idle" && (
              <div className="flex flex-col items-center gap-2.5 px-6 py-12 text-center">
                <span className="flex size-14 items-center justify-center rounded-2xl bg-canvas text-muted">
                  <Icon name="qr" size={26} />
                </span>
                <span className="text-base font-bold">Ready for the next visitor</span>
                <span className="text-[13px] text-muted">Scan a pass or type its code. The result shows here.</span>
              </div>
            )}
            {phase === "checking" && (
              <div className="flex flex-col items-center gap-3 px-6 py-12">
                <span className="spin spin-dark !size-[18px] !border-t-brand" aria-hidden="true" />
                <span className="text-sm font-semibold text-ink-2">Checking {code}…</span>
              </div>
            )}
            {phase === "result" && d && (
              <div className="toast-in flex flex-col">
                <div className="flex items-center gap-3.5 px-[22px] py-5" style={{ background: d.look.bg, color: d.look.fg }}>
                  <span className="flex size-12 flex-none items-center justify-center rounded-full text-white" style={{ background: d.look.iconBg }}>
                    {d.look.icon === "good" && <Icon name="check" size={24} strokeWidth={2.6} />}
                    {d.look.icon === "warn" && <Icon name="clock" size={24} strokeWidth={2.4} />}
                    {d.look.icon === "bad" && <Icon name="x" size={24} strokeWidth={2.6} />}
                  </span>
                  <span className="flex flex-col gap-0.5">
                    <span className="font-display text-xl font-semibold">{d.look.title}</span>
                    <span className="text-[13px] font-medium">{d.look.sub}</span>
                  </span>
                </div>
                {d.facts && (
                  <div className="flex flex-col gap-3 px-[22px] py-5">
                    <div className="flex items-center gap-3">
                      <span className="flex size-12 items-center justify-center rounded-full bg-canvas text-[15px] font-bold text-ink-2">{initials(name, 2)}</span>
                      <span className="flex flex-col gap-0.5">
                        <span className="text-lg font-bold">{name}</span>
                        <span className="text-[13px] text-muted">
                          {d.kind} · {res?.code}
                        </span>
                      </span>
                    </div>
                    <div className="flex flex-col rounded-xl border border-row">
                      {d.facts.map(([k, v], i) => (
                        <div key={k} className={`flex justify-between gap-3 px-3.5 py-2.5 text-[13px] ${i ? "border-t border-row" : ""}`}>
                          <span className="text-muted">{k}</span>
                          <span className="text-right font-semibold">{v}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="flex flex-wrap gap-2.5 px-[22px] pb-[22px]">
                  {d.look.actions.includes("in") && (
                    <button type="button" className="btn btn-ok !h-12 flex-1 !text-sm !font-bold" onClick={() => finish("in")}>
                      Check in
                    </button>
                  )}
                  {d.look.actions.includes("out") && (
                    <button type="button" className="btn btn-p !h-12 flex-1 !text-sm !font-bold" onClick={() => finish("out")}>
                      Check out
                    </button>
                  )}
                  {d.look.actions.includes("log") && (
                    <button type="button" className="btn btn-ok !h-12 flex-1 !text-sm !font-bold" onClick={() => finish("log")}>
                      Log entry
                    </button>
                  )}
                  {d.look.actions.includes("alert") && (
                    <button
                      type="button"
                      className="btn btn-p !h-12 flex-1 !text-sm !font-bold"
                      disabled={alerted}
                      onClick={() => {
                        setAlerted(true);
                        gate.log(`Blacklisted driver at the gate · ${name}`, "#B42318");
                        toast("Admins alerted", "Push and SMS sent to 2 admins", "danger");
                      }}
                    >
                      {alerted ? "Admins alerted" : "Alert admins"}
                    </button>
                  )}
                  {d.look.actions.includes("deny") && (
                    <button type="button" className="btn btn-g !h-12 !text-sm !font-bold" onClick={() => finish("deny")}>
                      Deny entry
                    </button>
                  )}
                  {d.look.showNext && (
                    <button type="button" className="btn btn-g !h-12 !text-sm !font-bold" onClick={reset}>
                      {d.look.nextLabel ?? "Next visitor"}
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>

          <section aria-labelledby="rec-h" className="flex flex-col gap-2.5 rounded-[20px] border border-line bg-white px-[22px] py-5">
            <h2 id="rec-h" className="m-0 font-display text-base font-semibold">
              This shift
            </h2>
            {log.map((l, i) => (
              <div key={i} className="flex items-center gap-3 border-t border-row py-2 text-[13px]">
                <span className="w-11 text-muted tabular-nums">{l.t}</span>
                <span className="size-2 flex-none rounded-full" style={{ background: l.c }} />
                <span className="flex-1 text-ink-2">{l.label}</span>
              </div>
            ))}
          </section>
        </div>
      </main>
    </div>
  );
}
