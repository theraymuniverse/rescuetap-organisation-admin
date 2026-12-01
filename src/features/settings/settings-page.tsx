"use client";

import Link from "next/link";
import { useState } from "react";
import { ErrorState, Sk, Spinner, usePageState } from "@/components/ui/page-state";
import { ChoiceChips, Field, PageHeader, TextArea, TextInput } from "@/components/ui/controls";
import { ConfirmDialog } from "@/components/ui/overlay";
import { useToast } from "@/components/ui/toast";
import { selectDriverCount, selectSeatsUsed, useDb, type NotifyPrefs, type OrgProfile } from "@/lib/api/db";
import { settings as api } from "@/lib/api";
import { MEMBER_SEATS } from "@/lib/mock/members";
import { DRIVER_SLOTS } from "@/lib/mock/drivers";
import { EMAIL_RE } from "@/lib/format";

export type SettingsTab = "general" | "seats" | "notify" | "security";

export function SettingsPage({ initialTab = "general" }: { initialTab?: SettingsTab }) {
  const { view, retry, retrying } = usePageState();
  const toast = useToast();
  const seats = useDb(selectSeatsUsed);
  const drivers = useDb(selectDriverCount);
  const org = useDb((s) => s.org);
  const notifySaved = useDb((s) => s.notify);
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [g, setG] = useState<OrgProfile>(org);
  const [gTried, setGTried] = useState(false);
  const [n, setN] = useState<NotifyPrefs>(notifySaved);
  const [saving, setSaving] = useState(false);

  const gDirty = JSON.stringify(g) !== JSON.stringify(org);
  const nDirty = JSON.stringify(n) !== JSON.stringify(notifySaved);
  const dirty = view === "live" && ((tab === "general" && gDirty) || (tab === "notify" && nDirty));

  const tabs: [SettingsTab, string, string][] = [
    ["general", "General", "Name, logo, contact"],
    ["seats", "Seats & plan", `${seats}/${MEMBER_SEATS} seats · ${drivers}/${DRIVER_SLOTS} drivers`],
    ["notify", "Notifications", "Who hears about what"],
    ["security", "Security", "Password, sessions, logins"],
  ];

  const save = async () => {
    if (tab === "general" && Object.keys(orgErrors(g)).length) {
      setGTried(true);
      toast("Check the highlighted fields", "Your changes aren’t saved yet", "danger");
      return;
    }
    setSaving(true);
    if (tab === "general") {
      await api.saveOrg(g);
      setGTried(false);
      toast("Profile saved", "Members will see the update next time they open the app");
    } else {
      await api.saveNotify(n);
      toast("Notification settings saved", "Applies to both admins");
    }
    setSaving(false);
  };

  return (
    <>
      <PageHeader title="Settings" subtitle="Your organization's profile, seats, alerts and security." />
      <div className="flex flex-wrap items-start gap-5 pb-12">
        <nav aria-label="Settings sections" className="card flex max-w-full flex-[1_1_200px] flex-col gap-0.5 p-2 md:max-w-[260px]">
          {tabs.map(([id, label, sub]) => {
            const on = tab === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={on ? "page" : undefined}
                onClick={() => setTab(id)}
                className={`flex flex-col items-start gap-0.5 rounded-[10px] px-3 py-2.5 text-left ${on ? "bg-brand-soft" : "hover:bg-canvas"}`}
              >
                <span className={`text-sm ${on ? "font-bold text-brand" : "font-semibold text-ink"}`}>{label}</span>
                <span className="text-xs text-muted">{sub}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-4">
          {view === "loading" && (
            <div aria-busy="true" aria-label="Loading settings" className="card flex flex-col gap-4 p-6">
              <Sk className="h-6 w-[220px]" />
              <Sk className="h-11" />
              <Sk className="h-11" />
              <Sk className="h-11" />
              <Sk className="h-24" />
            </div>
          )}
          {view === "error" && (
            <ErrorState title="We couldn't load your settings" body="Nothing has changed. Try again in a moment." onRetry={retry} retrying={retrying} />
          )}
          {view === "live" && tab === "general" && <GeneralTab g={g} setG={setG} tried={gTried} />}
          {view === "live" && tab === "seats" && <SeatsTab seats={seats} drivers={drivers} />}
          {view === "live" && tab === "notify" && <NotifyTab n={n} setN={setN} />}
          {view === "live" && tab === "security" && <SecurityTab />}
        </div>
      </div>

      {dirty && (
        <div
          role="region"
          aria-label="Unsaved changes"
          className="toast-in fixed bottom-6 left-1/2 z-40 flex w-[calc(100%-32px)] max-w-[640px] -translate-x-1/2 flex-wrap items-center gap-3 rounded-2xl bg-ink py-3 pr-3 pl-[18px] text-white shadow-[0_16px_32px_-12px_rgba(16,24,40,0.5)]"
        >
          <span className="flex-[1_1_200px] text-sm font-semibold">
            {tab === "general" ? "You have unsaved changes to your profile" : "You have unsaved notification changes"}
          </span>
          <button
            type="button"
            className="btn !h-[34px] !rounded-[10px] border-muted !px-3 !text-xs text-white"
            onClick={() => {
              if (tab === "general") {
                setG(org);
                setGTried(false);
              } else setN(notifySaved);
            }}
          >
            Discard
          </button>
          <button type="button" className="btn btn-p !h-[34px] !rounded-[10px] !px-3 !text-xs" onClick={save} disabled={saving}>
            {saving && <Spinner />}
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      )}
    </>
  );
}

function orgErrors(g: OrgProfile) {
  const e: Partial<Record<"name" | "email" | "phone", string>> = {};
  if (!g.name.trim()) e.name = "Enter your organization’s name";
  if (!EMAIL_RE.test(g.email.trim())) e.email = "Enter a valid contact email";
  if (g.phone.replace(/\D/g, "").length < 10) e.phone = "Enter a valid phone number";
  return e;
}

function Section({ id, title, sub, children, className = "" }: { id: string; title: string; sub?: string; children: React.ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={`card flex flex-col gap-5 p-6 ${className}`}>
      <div className="flex flex-col gap-1">
        <h2 id={id} className="m-0 font-display text-lg font-semibold">
          {title}
        </h2>
        {sub && <span className="text-[13px] text-muted">{sub}</span>}
      </div>
      {children}
    </section>
  );
}

function GeneralTab({ g, setG, tried }: { g: OrgProfile; setG: (g: OrgProfile) => void; tried: boolean }) {
  const toast = useToast();
  const e = tried ? orgErrors(g) : {};
  const set = <K extends keyof OrgProfile>(k: K, v: OrgProfile[K]) => setG({ ...g, [k]: v });
  const ini =
    g.name
      .trim()
      .split(/\s+/)
      .map((w) => w[0] || "")
      .join("")
      .slice(0, 2)
      .toUpperCase() || "RT";
  return (
    <Section id="g-h" title="Organization profile" sub="Members see this name and logo in the RescueTap app.">
      <div className="flex flex-wrap items-center gap-4">
        <span
          aria-hidden="true"
          className="flex size-[72px] items-center justify-center rounded-[18px] font-display text-2xl font-bold text-white"
          style={{ background: g.logo ? "#1E2A78" : "#DE2A32" }}
        >
          {ini}
        </span>
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <label className="btn btn-g !h-[34px] cursor-pointer !rounded-[10px] !px-3 !text-xs">
              Upload logo
              <input
                type="file"
                accept="image/png,image/jpeg"
                className="sr-only-x"
                onChange={(ev) => {
                  if (!ev.target.files?.[0]) return;
                  set("logo", true);
                  toast("Logo uploaded", "Save your changes to show it in the app");
                }}
              />
            </label>
            <button type="button" className="btn btn-g !h-[34px] !rounded-[10px] !px-3 !text-xs" onClick={() => set("logo", false)} disabled={!g.logo}>
              Remove
            </button>
          </div>
          <span className="text-xs text-muted">Square PNG or JPG, at least 256 × 256 px</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-4">
        <Field label="Organization name" error={e.name} className="flex-[1_1_260px]">
          <TextInput value={g.name} onChange={(ev) => set("name", ev.target.value)} invalid={!!e.name} />
        </Field>
        <Field label="Contact email" error={e.email} className="flex-[1_1_260px]">
          <TextInput type="email" value={g.email} onChange={(ev) => set("email", ev.target.value)} invalid={!!e.email} />
        </Field>
        <Field label="Contact phone" error={e.phone} className="flex-[1_1_260px]">
          <TextInput type="tel" value={g.phone} onChange={(ev) => set("phone", ev.target.value)} invalid={!!e.phone} />
        </Field>
        <Field label="Organization type" className="flex-[1_1_260px]">
          <select className="inp !h-11" value={g.kind} onChange={(ev) => set("kind", ev.target.value)}>
            {["Residential estate", "Corporate office", "School or campus", "Hospital", "NGO or community"].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Address">
        <TextArea value={g.address} onChange={(ev) => set("address", ev.target.value)} className="min-h-24" />
      </Field>
    </Section>
  );
}

const HISTORY = [
  { id: "SR-0014", what: "+10 member seats", when: "Sep 3, 2026", note: "Approved in 1 day", status: "Approved", bg: "#ECFDF3", fg: "#067647", dot: "#12B76A" },
  { id: "SR-0011", what: "+3 driver slots", when: "Jun 12, 2026", note: "Declined: plan allows 5 drivers. Upgrade to add more.", status: "Declined", bg: "#F2F4F7", fg: "#475467", dot: "#98A2B3" },
];

function SeatsTab({ seats, drivers }: { seats: number; drivers: number }) {
  const toast = useToast();
  const pending = useDb((s) => s.pendingRequest);
  const [r, setR] = useState({ users: "0", drivers: "0", urg: "Medium", why: "" });
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const errs = (() => {
    const e: { count?: boolean; why?: string } = {};
    if ((Number(r.users) || 0) <= 0 && (Number(r.drivers) || 0) <= 0) e.count = true;
    if (r.why.trim().length < 20) e.why = r.why.trim() ? "Add a bit more detail (at least 20 characters)" : "Tell the RescueTap team why you need them";
    return e;
  })();
  const shown = tried ? errs : {};
  const nErr = Object.keys(shown).length;

  const meter = (label: string, used: number, total: number, href: string, cta: string) => (
    <div className="flex flex-[1_1_240px] flex-col gap-2.5 rounded-[14px] bg-panel p-[18px]">
      <span className="flex justify-between text-sm font-semibold">
        <span>{label}</span>
        <span>
          {used} / {total}
        </span>
      </span>
      <span className="block h-2 overflow-hidden rounded bg-line-2">
        <span className="block h-full rounded bg-brand" style={{ width: `${Math.min(100, Math.round((used / total) * 100))}%` }} />
      </span>
      <Link href={href} className="text-xs font-semibold text-brand no-underline hover:text-brand-dark">
        {cta} →
      </Link>
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <Section id="s-h" title="Seats and plan" sub="Organization plan · paid by your organization · renews Jan 1, 2027">
        <div className="flex flex-wrap gap-3.5">
          {meter("Member seats", seats, MEMBER_SEATS, "/members", "Manage members")}
          {meter("Driver slots", drivers, DRIVER_SLOTS, "/vehicles", "Manage vehicles")}
        </div>
      </Section>

      {pending ? (
        <div role="status" className="flex flex-wrap items-center gap-3.5 rounded-2xl border border-[#FEDF89] bg-warn-soft px-[18px] py-4">
          <span className="flex size-10 items-center justify-center rounded-xl bg-white text-warn-ink">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </span>
          <span className="flex flex-[1_1_240px] flex-col gap-0.5">
            <span className="text-sm font-bold text-[#7A2E0E]">Request {pending.id} is waiting for review</span>
            <span className="text-[13px] text-[#93370D]">{pending.line} · RescueTap usually replies within 1 working day</span>
          </span>
          <button type="button" className="btn btn-g !h-[34px] !rounded-[10px] !px-3 !text-xs" onClick={() => setConfirm(true)}>
            Withdraw request
          </button>
        </div>
      ) : (
        <Section id="r-h" title="Request more seats" sub="Sent to the RescueTap team. You'll get an email when it's reviewed." className="!gap-[18px]">
          {nErr > 0 && (
            <div role="alert" className="rounded-xl border border-[#FECDCA] bg-danger-soft px-3.5 py-3 text-[13px] font-semibold text-[#912018]">
              Fix {nErr} {nErr === 1 ? "thing" : "things"} to send this request.
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap gap-4">
              <Field label="Extra member seats" className="flex-[1_1_200px]">
                <TextInput type="number" min={0} value={r.users} onChange={(e) => setR({ ...r, users: e.target.value })} invalid={!!shown.count} />
              </Field>
              <Field label="Extra driver slots" className="flex-[1_1_200px]">
                <TextInput type="number" min={0} value={r.drivers} onChange={(e) => setR({ ...r, drivers: e.target.value })} invalid={!!shown.count} />
              </Field>
            </div>
            {shown.count && <span className="text-xs font-medium text-danger-ink">Ask for at least 1 seat or driver slot</span>}
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-semibold text-ink-2">How soon do you need them?</span>
            <ChoiceChips
              value={r.urg}
              onChange={(urg) => setR({ ...r, urg })}
              options={["Low", "Medium", "High"].map((u) => ({ id: u, label: u }))}
            />
          </div>
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink-2">
            Why do you need them?
            <TextArea
              value={r.why}
              onChange={(e) => setR({ ...r, why: e.target.value })}
              placeholder="e.g. 12 new staff join in December and we're adding a staff shuttle."
              invalid={!!shown.why}
              className="min-h-24"
            />
            <span className="flex justify-between text-xs font-medium">
              <span className="text-danger-ink">{shown.why ?? ""}</span>
              <span className="text-muted">{r.why.trim().length} / 20 min</span>
            </span>
          </label>
          <div className="flex justify-end">
            <button
              type="button"
              className="btn btn-p"
              disabled={sending}
              onClick={async () => {
                if (Object.keys(errs).length) {
                  setTried(true);
                  return;
                }
                setSending(true);
                const id = await api.requestSeats(Number(r.users) || 0, Number(r.drivers) || 0, r.urg);
                setSending(false);
                setTried(false);
                setR({ users: "0", drivers: "0", urg: "Medium", why: "" });
                toast("Request sent", `${id} · we’ll email you when it’s reviewed`);
              }}
            >
              {sending && <Spinner />}
              {sending ? "Sending…" : "Send request"}
            </button>
          </div>
        </Section>
      )}

      <section aria-labelledby="h-h" className="card flex flex-col gap-3 p-6">
        <h2 id="h-h" className="m-0 font-display text-base font-semibold">
          Past requests
        </h2>
        {HISTORY.map((h) => (
          <div key={h.id} className="flex flex-wrap items-center gap-3 border-t border-row py-3">
            <span className="flex flex-[1_1_240px] flex-col gap-0.5">
              <span className="text-sm font-semibold">
                {h.id} · {h.what}
              </span>
              <span className="text-xs text-muted">
                {h.when} · {h.note}
              </span>
            </span>
            <span className="inline-flex h-6 items-center gap-[5px] rounded-full px-[9px] text-[11px] font-bold" style={{ background: h.bg, color: h.fg }}>
              <span className="size-1.5 rounded-full" style={{ background: h.dot }} />
              {h.status}
            </span>
          </div>
        ))}
      </section>

      <ConfirmDialog
        open={confirm}
        icon={null}
        onClose={() => setConfirm(false)}
        title="Withdraw this request?"
        body="The RescueTap team will stop reviewing it. You can send a new one any time."
        confirmLabel="Withdraw"
        onConfirm={async () => {
          setConfirm(false);
          const id = await api.withdrawRequest();
          toast("Request withdrawn", `${id} was cancelled`, "neutral");
        }}
      />
    </div>
  );
}

const NOTIFY_ROWS: [keyof NotifyPrefs, string, string][] = [
  ["sos", "A member raises an SOS", "Live location and voice note included"],
  ["report", "A new report is sent", "Any category or priority"],
  ["critical", "A report is High or Critical priority", "In addition to the report alert"],
  ["unack", "An SOS isn’t acknowledged in 5 minutes", "Escalation to every admin"],
  ["visitor", "A visitor checks in", "Only for passes you created"],
  ["weekly", "Weekly summary", "Every Monday at 8:00"],
];
const CHANNELS = ["push", "email", "SMS"];

function NotifyTab({ n, setN }: { n: NotifyPrefs; setN: (n: NotifyPrefs) => void }) {
  const admins = useDb((s) => s.members.filter((m) => m.role === "Admin" && m.status === "active").length);
  const GRID = "grid grid-cols-[minmax(240px,1fr)_80px_80px_80px] gap-2";
  return (
    <Section id="n-h" title="Alerts and notifications" sub={`Goes to every admin (${admins}). Push notifications for SOS alerts can't be turned off.`} className="!gap-4">
      <div className="overflow-x-auto">
        <div className="flex min-w-[560px] flex-col">
          <div className={`${GRID} rounded-[10px] bg-panel px-3 py-2.5 text-[11px] font-bold tracking-[0.04em] text-subtle`}>
            <span>WHEN</span>
            <span className="text-center">PUSH</span>
            <span className="text-center">EMAIL</span>
            <span className="text-center">SMS</span>
          </div>
          {NOTIFY_ROWS.map(([key, label, sub]) => (
            <div key={key} className={`${GRID} row-hover items-center border-b border-row p-3`}>
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold">{label}</span>
                <span className="text-xs text-muted">{sub}</span>
              </span>
              {CHANNELS.map((c, i) => {
                const locked = key === "sos" && i === 0;
                return (
                  <span key={c} className="flex justify-center">
                    <input
                      type="checkbox"
                      checked={n[key][i]}
                      disabled={locked}
                      aria-label={`${label} by ${c}`}
                      onChange={() => {
                        const row = [...n[key]] as [boolean, boolean, boolean];
                        row[i] = !row[i];
                        setN({ ...n, [key]: row });
                      }}
                      className="size-[18px] cursor-pointer accent-brand disabled:cursor-not-allowed"
                    />
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}

const LOGINS: [string, string, string, string, "ok" | "fail" | "blocked"][] = [
  ["Today, 16:31", "Tester Number 1", "Chrome on macOS", "Abuja", "ok"],
  ["Today, 08:02", "Amaka Obi", "Chrome on Android", "Abuja", "ok"],
  ["Nov 8, 22:49", "Ngozi Okafor", "Safari on iPhone", "Kuje", "ok"],
  ["Nov 8, 22:48", "Ngozi Okafor", "Safari on iPhone", "Kuje", "fail"],
  ["Nov 6, 09:15", "Tester Number 1", "Safari on iPhone", "Keffi", "ok"],
  ["Nov 2, 03:12", "Unknown", "Firefox on Linux", "Outside Nigeria", "blocked"],
];
const LOGIN_ST = {
  ok: { label: "Signed in", bg: "#ECFDF3", fg: "#067647", dot: "#12B76A" },
  fail: { label: "Wrong password", bg: "#FFFAEB", fg: "#B54708", dot: "#F5A30B" },
  blocked: { label: "Blocked", bg: "#FEF3F2", fg: "#B42318", dot: "#F04438" },
};

function SecurityTab() {
  const toast = useToast();
  const sessions = useDb((s) => s.sessions);
  const tfa = useDb((s) => s.twoFactor);
  const [pw, setPw] = useState({ cur: "", next: "", conf: "" });
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);

  const pwErrs = (() => {
    const e: Partial<Record<"cur" | "next" | "conf", string>> = {};
    if (!pw.cur) e.cur = "Enter your current password";
    if (pw.next.length < 8) e.next = "Use at least 8 characters";
    else if (!/\d/.test(pw.next) || !/[A-Za-z]/.test(pw.next)) e.next = "Mix letters and at least one number";
    else if (pw.next === pw.cur) e.next = "Choose a password you haven’t used here";
    if (pw.conf !== pw.next) e.conf = "Passwords don’t match";
    return e;
  })();
  const shown = tried ? pwErrs : {};

  let sc = 0;
  if (pw.next.length >= 8) sc++;
  if (/\d/.test(pw.next) && /[A-Za-z]/.test(pw.next)) sc++;
  if (/[A-Z]/.test(pw.next) && /[a-z]/.test(pw.next)) sc++;
  if (/[^A-Za-z0-9]/.test(pw.next) || pw.next.length >= 12) sc++;
  const sCol = sc <= 1 ? "#F04438" : sc === 2 ? "#F5A30B" : "#12B76A";

  const GRID = "grid grid-cols-[140px_minmax(140px,1fr)_minmax(160px,1fr)_130px_120px] gap-2.5";

  return (
    <div className="flex flex-col gap-4">
      <Section id="p-h" title="Change password" className="!gap-4">
        {(
          [
            ["cur", "Current password", "current-password"],
            ["next", "New password", "new-password"],
            ["conf", "Confirm new password", "new-password"],
          ] as const
        ).map(([k, label, ac]) => (
          <Field key={k} label={label} error={shown[k]} className="max-w-[420px]">
            <TextInput type="password" autoComplete={ac} value={pw[k]} onChange={(e) => setPw({ ...pw, [k]: e.target.value })} invalid={!!shown[k]} />
          </Field>
        ))}
        <div className="flex max-w-[420px] flex-col gap-1.5">
          <span className="flex gap-1" aria-hidden="true">
            {[1, 2, 3, 4].map((i) => (
              <span key={i} className="h-1 flex-1 rounded-sm" style={{ background: pw.next && sc >= i ? sCol : "#E4E7EC" }} />
            ))}
          </span>
          <span className="text-xs text-muted">
            {!pw.next ? "Use 8 or more characters with letters and numbers." : `${["Too weak", "Weak", "Okay", "Strong", "Very strong"][sc]} password`}
          </span>
        </div>
        <div>
          <button
            type="button"
            className="btn btn-p"
            disabled={saving}
            onClick={async () => {
              if (Object.keys(pwErrs).length) {
                setTried(true);
                return;
              }
              setSaving(true);
              await api.changePassword();
              setSaving(false);
              setTried(false);
              setPw({ cur: "", next: "", conf: "" });
              toast("Password updated", "Use it the next time you sign in");
            }}
          >
            {saving && <Spinner />}
            {saving ? "Updating…" : "Update password"}
          </button>
        </div>
      </Section>

      <section aria-labelledby="t-h" className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <div className="flex flex-[1_1_280px] flex-col gap-1">
          <h2 id="t-h" className="m-0 font-display text-lg font-semibold">
            Two-step verification
          </h2>
          <span className="text-[13px] leading-normal text-muted">
            Ask for a 6-digit code sent by SMS when someone signs in to this dashboard on a new device.
          </span>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={tfa}
          aria-label="Two-step verification"
          onClick={async () => {
            const on = !tfa;
            await api.setTwoFactor(on);
            toast(
              on ? "Two-step verification on" : "Two-step verification off",
              on ? "New devices will need an SMS code" : "Only your password is needed to sign in",
              on ? "ok" : "neutral",
            );
          }}
          className="flex h-[30px] w-[52px] rounded-full p-[3px] transition-colors"
          style={{ background: tfa ? "#079455" : "#D0D5DD", justifyContent: tfa ? "flex-end" : "flex-start" }}
        >
          <span className="size-6 rounded-full bg-white shadow-[0_1px_3px_rgba(16,24,40,0.3)]" />
        </button>
      </section>

      <section aria-labelledby="se-h" className="card flex flex-col gap-3 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <h2 id="se-h" className="m-0 font-display text-lg font-semibold">
            Where you&apos;re signed in
          </h2>
          <button
            type="button"
            className="btn btn-g !h-[34px] !rounded-[10px] !px-3 !text-xs !text-danger-ink"
            disabled={sessions.length <= 1}
            onClick={() => setConfirmAll(true)}
          >
            Sign out everywhere else
          </button>
        </div>
        {sessions.map((s) => (
          <div key={s.id} className="flex flex-wrap items-center gap-3 border-t border-row py-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-canvas text-ink-2">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="2" y="4" width="20" height="13" rx="2" />
                <path d="M8 21h8" />
                <path d="M12 17v4" />
              </svg>
            </span>
            <span className="flex flex-[1_1_200px] flex-col gap-0.5">
              <span className="text-sm font-semibold">{s.device}</span>
              <span className="text-xs text-muted">{s.where}</span>
            </span>
            {s.current ? (
              <span className="inline-flex h-6 items-center gap-[5px] rounded-full bg-ok-soft px-[9px] text-[11px] font-bold text-ok-ink">
                <span className="size-1.5 rounded-full bg-ok" />
                This device
              </span>
            ) : (
              <button
                type="button"
                className="btn btn-g !h-[34px] !rounded-[10px] !px-3 !text-xs"
                onClick={async () => {
                  await api.signOutSession(s.id);
                  toast("Signed out", s.device, "neutral");
                }}
              >
                Sign out
              </button>
            )}
          </div>
        ))}
      </section>

      <section aria-labelledby="la-h" className="card flex flex-col gap-3 p-6">
        <div className="flex flex-col gap-1">
          <h2 id="la-h" className="m-0 font-display text-lg font-semibold">
            Login activity
          </h2>
          <span className="text-[13px] text-muted">Dashboard sign-ins by your admins over the last 30 days.</span>
        </div>
        <div className="overflow-x-auto">
          <div className="flex min-w-[660px] flex-col">
            <div className={`${GRID} rounded-[10px] bg-panel px-3 py-2.5 text-[11px] font-bold tracking-[0.04em] text-subtle`}>
              <span>WHEN</span>
              <span>WHO</span>
              <span>DEVICE</span>
              <span>LOCATION</span>
              <span>RESULT</span>
            </div>
            {LOGINS.map(([when, who, device, where, res], i) => {
              const st = LOGIN_ST[res];
              return (
                <div key={i} className={`${GRID} row-hover items-center border-b border-row px-3 py-[11px] text-[13px] text-ink-2`}>
                  <span className="text-muted">{when}</span>
                  <span className="font-semibold">{who}</span>
                  <span>{device}</span>
                  <span>{where}</span>
                  <span className="inline-flex h-6 items-center gap-[5px] justify-self-start rounded-full px-[9px] text-[11px] font-bold whitespace-nowrap" style={{ background: st.bg, color: st.fg }}>
                    <span className="size-1.5 rounded-full" style={{ background: st.dot }} />
                    {st.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={confirmAll}
        icon={null}
        onClose={() => setConfirmAll(false)}
        title="Sign out everywhere else?"
        body="Every other browser and phone signed in to this dashboard will be signed out right away."
        confirmLabel="Sign out others"
        onConfirm={async () => {
          setConfirmAll(false);
          await api.signOutOthers();
          toast("Signed out of other devices", "Only this browser is still signed in", "neutral");
        }}
      />
    </div>
  );
}
