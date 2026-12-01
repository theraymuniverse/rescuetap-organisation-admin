"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { EmptyState, ErrorState, Spinner, TableSkeleton, usePageState } from "@/components/ui/page-state";
import {
  ChoiceChips,
  Field,
  FormErrorSummary,
  PageHeader,
  PiiToggle,
  QrGrid,
  SearchBox,
  Segmented,
  StatTile,
  StatusPill,
  TextInput,
  type StatusStyle,
} from "@/components/ui/controls";
import { ConfirmDialog, Drawer } from "@/components/ui/overlay";
import { useToast } from "@/components/ui/toast";
import { useDb } from "@/lib/api/db";
import { passes as api, type NewPassInput } from "@/lib/api";
import { DEMO_TODAY_ISO } from "@/lib/clock";
import { EMAIL_RE, initials, maskName, maskPhone } from "@/lib/format";
import { ADMIN_NAME } from "@/lib/mock/incidents";
import type { NotifyChannel, PassStatus, PassWhen, VisitorPass } from "@/lib/types";

const ST: Record<PassStatus, StatusStyle> = {
  expected: { label: "Expected", bg: "#FFFFFF", border: "#D0D5DD", fg: "#344054", dot: "#98A2B3" },
  in: { label: "On site", bg: "#ECFDF3", fg: "#067647", dot: "#12B76A" },
  overdue: { label: "Overdue", bg: "#FFFAEB", fg: "#B54708", dot: "#F5A30B" },
  out: { label: "Checked out", bg: "#F2F4F7", fg: "#475467", dot: "#98A2B3" },
  cancelled: { label: "Cancelled", bg: "#F2F4F7", fg: "#475467", dot: "transparent" },
};
const ORDER: Record<PassStatus, number> = { overdue: 0, expected: 1, in: 2, out: 3, cancelled: 4 };
const GRID = "grid grid-cols-[minmax(200px,1.6fr)_minmax(180px,1.6fr)_96px_130px_130px_190px] gap-3";

const subOf = (p: VisitorPass) =>
  p.status === "overdue"
    ? `In since ${p.inAt} · due out ${p.end}`
    : p.status === "in"
      ? `In since ${p.inAt}`
      : p.status === "out"
        ? `${p.inAt} – ${p.outAt}${p.late ? " · left late" : ""}`
        : p.status === "expected"
          ? p.when === "today"
            ? `Arrives ${p.start}`
            : "Pass sent"
          : "Pass withdrawn";

type Tab = "today" | "upcoming" | "past";

export function VisitorsPage({ initialQuery = "" }: { initialQuery?: string }) {
  const { view, retry, retrying } = usePageState();
  const toast = useToast();
  const passes = useDb((s) => s.passes);
  const hide = useDb((s) => s.hidePii);
  const [tab, setTab] = useState<Tab>("today");
  const [q, setQ] = useState(initialQuery);
  const [drawer, setDrawer] = useState<null | "new" | "pass">(null);
  const [viewCode, setViewCode] = useState<string | null>(null);
  const [justCreated, setJustCreated] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const [cancelCode, setCancelCode] = useState<string | null>(null);

  const today = passes.filter((p) => p.when === "today");
  const count = (when: PassWhen) => passes.filter((p) => p.when === when).length;
  const nameOf = (n: string) => (hide ? maskName(n) : n);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    let list = passes.filter((p) => p.when === tab);
    if (term) list = list.filter((p) => `${p.name} ${p.code} ${p.plate} ${p.purpose}`.toLowerCase().includes(term));
    if (tab === "today") list = [...list].sort((a, b) => ORDER[a.status] - ORDER[b.status]);
    return list;
  }, [passes, tab, q]);

  const openNew = () => {
    setDrawer("new");
    setJustCreated(false);
  };
  const close = () => {
    setDrawer(null);
    setJustCreated(false);
  };

  const checkIn = async (p: VisitorPass) => {
    const t = await api.checkIn(p.code);
    toast(`${p.name} checked in`, `Pass ${p.code} · ${t}`);
  };
  const checkOut = async (p: VisitorPass) => {
    const late = p.status === "overdue";
    const t = await api.checkOut(p.code);
    toast(`${p.name} checked out`, `Pass ${p.code} · ${t}${late ? " · left late" : ""}`);
  };

  const viewed = passes.find((p) => p.code === viewCode);
  const cancelling = passes.find((p) => p.code === cancelCode);
  const showEmpty = view === "empty" || (view === "live" && passes.length === 0);

  return (
    <>
      <PageHeader
        title="Visitors"
        subtitle="Passes for guests, contractors and deliveries. Check people in and out as they arrive."
        actions={
          <>
            <PiiToggle />
            <Link href="/verify" className="btn btn-g">
              <Icon name="scanLine" size={17} />
              Gate mode
            </Link>
            <button type="button" className="btn btn-p" onClick={openNew}>
              <Icon name="plus" size={17} strokeWidth={2.2} />
              New pass
            </button>
          </>
        }
      />

      {view === "loading" && <TableSkeleton label="Loading visitors" />}
      {view === "error" && (
        <ErrorState
          title="We couldn't load visitor passes"
          body="Check your internet connection and try again. Gate mode still works offline for passes it has already seen."
          onRetry={retry}
          retrying={retrying}
        />
      )}
      {showEmpty && (
        <EmptyState
          icon="userPlus"
          title="No visitor passes yet"
          body="Create a pass and your guest gets a code and QR by email or SMS. Your gate team scans it when they arrive."
        >
          <button type="button" className="btn btn-p" onClick={openNew}>
            Create the first pass
          </button>
        </EmptyState>
      )}

      {view === "live" && passes.length > 0 && (
        <>
          <section aria-label="Today at a glance" className="flex flex-wrap gap-3.5">
            <StatTile value={today.filter((p) => p.status === "in" || p.status === "overdue").length} label="On site now" sub="Checked in and not yet out" bg="#ECFDF3" fg="#067647" />
            <StatTile value={today.filter((p) => p.status === "expected").length} label="Still expected today" sub="Pass is valid, not arrived yet" bg="#F4F5F7" fg="#344054" />
            <StatTile value={today.filter((p) => p.status === "overdue").length} label="Overdue" sub="Past their leave-by time" bg="#FFFAEB" fg="#B54708" />
            <StatTile value={today.filter((p) => p.status === "out").length} label="Checked out today" sub="Visits completed" bg="#F4F5F7" fg="#344054" />
          </section>

          <section aria-label="Passes" className="card flex flex-col gap-3.5 p-[18px]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Segmented<Tab>
                value={tab}
                onChange={setTab}
                options={[
                  { id: "today", label: "Today", count: today.length },
                  { id: "upcoming", label: "Upcoming", count: count("upcoming") },
                  { id: "past", label: "History", count: count("past") },
                ]}
              />
              <SearchBox value={q} onChange={setQ} placeholder="Name, pass code or plate" label="Search passes" className="min-w-[200px] flex-[0_1_300px]" />
            </div>
            <div className="overflow-x-auto">
              <div className="flex min-w-[900px] flex-col">
                <div className={`${GRID} rounded-[10px] bg-panel px-3 py-2.5 text-[11px] font-bold tracking-[0.04em] text-subtle`}>
                  <span>VISITOR</span>
                  <span>PURPOSE</span>
                  <span>PASS</span>
                  <span>TIME</span>
                  <span>STATUS</span>
                  <span className="text-right">ACTIONS</span>
                </div>
                {rows.map((p) => (
                  <div
                    key={p.code}
                    className={`${GRID} row-hover items-center border-b border-row p-3`}
                    style={{ background: p.code === flash ? "#FFF7F7" : undefined }}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="flex size-9 flex-none items-center justify-center rounded-full bg-canvas text-xs font-bold text-ink-2">
                        {hide ? "••" : initials(p.name, 2)}
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="flex items-center gap-1.5 truncate text-sm font-semibold">
                          {nameOf(p.name)}
                          {p.recurring && <span className="rounded-md bg-canvas px-1.5 py-px text-[10px] font-bold text-muted">RECURRING</span>}
                        </span>
                        <span className="text-xs text-muted">{hide ? maskPhone(p.phone) : p.phone}</span>
                      </span>
                    </span>
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate text-[13px] text-ink-2">{p.purpose}</span>
                      <span className="text-xs text-muted">{p.plate}</span>
                    </span>
                    <span className="text-[13px] font-bold tabular-nums">{p.code}</span>
                    <span className="flex flex-col gap-0.5">
                      <span className="text-[13px] text-ink-2 tabular-nums">
                        {p.start} – {p.end}
                      </span>
                      <span className="text-xs text-muted">{p.date}</span>
                    </span>
                    <span className="flex flex-col items-start gap-[3px]">
                      <StatusPill st={ST[p.status]} size="md" />
                      <span className="text-[11px] text-muted">{subOf(p)}</span>
                    </span>
                    <span className="flex justify-end gap-1.5">
                      {p.status === "expected" && p.when === "today" && (
                        <button type="button" className="btn btn-g !h-[34px] !rounded-[10px] !px-3 !text-xs" onClick={() => checkIn(p)}>
                          Check in
                        </button>
                      )}
                      {(p.status === "in" || p.status === "overdue") && (
                        <button type="button" className="btn btn-g !h-[34px] !rounded-[10px] !px-3 !text-xs" onClick={() => checkOut(p)}>
                          Check out
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-g size-[34px] !rounded-[10px] !p-0"
                        aria-label={`View pass ${p.code}`}
                        onClick={() => {
                          setViewCode(p.code);
                          setJustCreated(false);
                          setDrawer("pass");
                        }}
                      >
                        <Icon name="eye" size={16} />
                      </button>
                      {p.status === "expected" && (
                        <button
                          type="button"
                          className="btn btn-g size-[34px] !rounded-[10px] !p-0"
                          aria-label={`Cancel pass ${p.code}`}
                          onClick={() => setCancelCode(p.code)}
                        >
                          <Icon name="x" size={16} />
                        </button>
                      )}
                    </span>
                  </div>
                ))}
                {rows.length === 0 && (
                  <div className="flex flex-col items-center gap-1.5 px-3 py-10 text-center">
                    <span className="text-sm font-semibold">
                      {q.trim() ? `No passes match "${q}"` : tab === "upcoming" ? "No upcoming visits" : tab === "past" ? "No past visits yet" : "No visitors today"}
                    </span>
                    <span className="text-[13px] text-muted">
                      {q.trim() ? "Try a name, a pass code like BH-0007 or a plate number." : "Passes you create appear here."}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </section>
        </>
      )}

      {drawer === "new" && (
        <NewPassDrawer
          onClose={close}
          onCreated={(p) => {
            setViewCode(p.code);
            setJustCreated(true);
            setDrawer("pass");
            setTab(p.when === "today" ? "today" : "upcoming");
            setFlash(p.code);
            toast(`Pass ${p.code} created`, `${p.name} · ${p.date}, ${p.start} – ${p.end}`);
          }}
        />
      )}

      <Drawer
        open={drawer === "pass" && !!viewed}
        onClose={close}
        title={justCreated ? "Pass created" : "Visitor pass"}
        footer={
          viewed && (
            <>
              {viewed.status === "expected" ? (
                <button type="button" className="btn btn-g !text-danger-ink" onClick={() => setCancelCode(viewed.code)}>
                  Cancel pass
                </button>
              ) : (
                <span />
              )}
              <div className="flex gap-2.5">
                {justCreated && (
                  <button type="button" className="btn btn-g" onClick={openNew}>
                    Create another
                  </button>
                )}
                <button type="button" className="btn btn-p" onClick={close}>
                  Done
                </button>
              </div>
            </>
          )
        }
      >
        {viewed && <PassView p={viewed} hide={hide} justCreated={justCreated} />}
      </Drawer>

      <ConfirmDialog
        open={!!cancelling}
        onClose={() => setCancelCode(null)}
        title={cancelling ? `Cancel pass ${cancelling.code}?` : ""}
        body={
          cancelling &&
          `${hide ? "This visitor" : cancelling.name} won’t be able to use this code at the gate. We’ll let them know by ${
            cancelling.notify === "SMS" ? "SMS" : "email"
          }.`
        }
        cancelLabel="Keep pass"
        confirmLabel="Cancel pass"
        onConfirm={async () => {
          if (!cancelling) return;
          const { code, name } = cancelling;
          setCancelCode(null);
          await api.cancel(code);
          toast(`Pass ${code} cancelled`, `${name} has been told`, "neutral");
        }}
      />
    </>
  );
}

function PassView({ p, hide, justCreated }: { p: VisitorPass; hide: boolean; justCreated: boolean }) {
  const toast = useToast();
  const st = ST[p.status];
  const channel = p.notify === "SMS" ? "SMS" : "email";
  return (
    <>
      {justCreated && (
        <div className="flex items-center gap-2.5 rounded-xl bg-ok-soft px-3.5 py-3 text-[13px] font-semibold text-ok-ink">
          <Icon name="checkCircle" size={16} />
          Sent to {p.notify === "SMS" ? (hide ? maskPhone(p.phone) : p.phone) : hide ? "their email" : p.email}. Share the code if they ask
          for it again.
        </div>
      )}
      <div className="overflow-hidden rounded-[20px] border border-line">
        <div className="flex items-center justify-between gap-3 bg-brand px-5 py-[18px] text-white">
          <span className="flex flex-col gap-0.5">
            <span className="text-xs font-semibold">VISITOR PASS · {ADMIN_NAME.toUpperCase()}</span>
            <span className="font-display text-[26px] font-bold tracking-[0.04em]">{p.code}</span>
          </span>
          <span className="inline-flex h-[26px] items-center gap-[5px] rounded-full bg-white px-2.5 text-xs font-bold" style={{ color: st.fg }}>
            <span className="size-1.5 rounded-full" style={{ background: st.dot === "transparent" ? "#98A2B3" : st.dot }} />
            {st.label}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-5 p-5">
          <QrGrid code={p.code} label={`QR code for pass ${p.code}`} />
          <div className="flex flex-[1_1_180px] flex-col gap-2.5 text-[13px] text-muted">
            <span className="text-[17px] font-bold text-ink">{hide ? maskName(p.name) : p.name}</span>
            <span>
              {p.date} · {p.start} – {p.end}
            </span>
            <span>{p.purpose || "No purpose given"}</span>
            <span>{p.plate || "No vehicle"}</span>
            <span>{hide ? maskPhone(p.phone) : p.phone}</span>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-g !h-[34px] !rounded-[10px] !px-3 !text-xs"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(p.code);
            } catch {
              /* clipboard unavailable */
            }
            toast("Code copied", `${p.code} is on your clipboard`);
          }}
        >
          Copy code
        </button>
        <button type="button" className="btn btn-g !h-[34px] !rounded-[10px] !px-3 !text-xs" onClick={() => toast("Pass downloaded", `${p.code}.pdf saved to your downloads`)}>
          Download pass
        </button>
        <button type="button" className="btn btn-g !h-[34px] !rounded-[10px] !px-3 !text-xs" onClick={() => toast("Pass sent again", `We re-sent ${p.code} by ${channel}`)}>
          Resend by {channel}
        </button>
      </div>
      <div className="flex flex-col gap-2.5">
        <span className="eyebrow">Activity</span>
        {p.log.map((l, i) => (
          <div key={i} className="flex gap-3 text-[13px] text-ink-2">
            <span className="w-[92px] flex-none text-muted tabular-nums">{l[0]}</span>
            <span>{l[1]}</span>
          </div>
        ))}
      </div>
    </>
  );
}

const BLANK: NewPassInput = {
  name: "",
  phone: "",
  email: "",
  plate: "",
  purpose: "",
  date: DEMO_TODAY_ISO,
  start: "17:00",
  end: "18:00",
  notify: "Email",
  recurring: false,
};

function validate(f: NewPassInput) {
  const e: Partial<Record<keyof NewPassInput, string>> = {};
  if (!f.name.trim()) e.name = "Enter the visitor’s full name";
  const d = f.phone.replace(/\D/g, "");
  if (!d) e.phone = "Enter a phone number so the gate can reach them";
  else if (d.length < 10 || d.length > 11) e.phone = "Use 10 digits after +234, e.g. 803 555 0142";
  if (f.notify === "Email" && !f.email.trim()) e.email = "Add an email, or send the pass by SMS";
  else if (f.email.trim() && !EMAIL_RE.test(f.email.trim())) e.email = "Enter a valid email address";
  if (!f.date) e.date = "Pick a date";
  else if (f.date < DEMO_TODAY_ISO) e.date = "Pick today or a future date";
  if (f.end <= f.start) e.end = "The leave-by time must be after the arrival time";
  return e;
}

function NewPassDrawer({ onClose, onCreated }: { onClose: () => void; onCreated: (p: VisitorPass) => void }) {
  const [f, setF] = useState<NewPassInput>(BLANK);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const errs = tried ? validate(f) : {};
  const nErr = Object.keys(errs).length;
  const set = <K extends keyof NewPassInput>(k: K, v: NewPassInput[K]) => setF((s) => ({ ...s, [k]: v }));

  const submit = async () => {
    if (Object.keys(validate(f)).length) {
      setTried(true);
      return;
    }
    setSaving(true);
    const p = await api.create(f);
    setSaving(false);
    onCreated(p);
  };

  return (
    <Drawer
      open
      onClose={onClose}
      title="New visitor pass"
      footer={
        <>
          <span />
          <div className="flex gap-2.5">
            <button type="button" className="btn btn-g" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn btn-p" onClick={submit} disabled={saving}>
              {saving && <Spinner />}
              {saving ? "Creating pass…" : "Create pass"}
            </button>
          </div>
        </>
      }
    >
      <div className="flex items-center gap-2.5 rounded-xl bg-panel px-3.5 py-3 text-[13px] text-ink-2">
        <Icon name="file" size={16} className="text-muted" />
        <span>
          This pass will get the code <b>{api.nextCode()}</b>
        </span>
      </div>
      <FormErrorSummary count={nErr} noun="create this pass" />
      <Field label="Full name" error={errs.name}>
        <TextInput value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Ada Nwankwo" invalid={!!errs.name} />
      </Field>
      <div className="flex flex-wrap gap-3.5">
        <Field label="Phone number" error={errs.phone} className="flex-[1_1_200px]">
          <span className="flex gap-2">
            <span className="flex h-11 items-center rounded-xl border border-line-3 px-3 text-sm font-semibold text-ink-2">+234</span>
            <TextInput inputMode="tel" value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="803 555 0142" invalid={!!errs.phone} />
          </span>
        </Field>
        <Field label="Email" error={errs.email} className="flex-[1_1_200px]">
          <TextInput type="email" value={f.email} onChange={(e) => set("email", e.target.value)} placeholder="name@example.com" invalid={!!errs.email} />
        </Field>
      </div>
      <Field label="Purpose of visit">
        <TextInput value={f.purpose} onChange={(e) => set("purpose", e.target.value)} placeholder="e.g. Meeting with the facility manager" />
      </Field>
      <Field label="Vehicle plate number" hint="Optional">
        <TextInput value={f.plate} onChange={(e) => set("plate", e.target.value)} placeholder="e.g. ABJ 482 KF" />
      </Field>
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap gap-3.5">
          <Field label="Date" error={errs.date} className="flex-[1_1_150px]">
            <TextInput type="date" value={f.date} min={DEMO_TODAY_ISO} onChange={(e) => set("date", e.target.value)} invalid={!!errs.date} />
          </Field>
          <Field label="Arrives" className="flex-[1_1_110px]">
            <TextInput type="time" value={f.start} onChange={(e) => set("start", e.target.value)} />
          </Field>
          <Field label="Leaves by" className="flex-[1_1_110px]">
            <TextInput type="time" value={f.end} onChange={(e) => set("end", e.target.value)} invalid={!!errs.end} />
          </Field>
        </div>
        {errs.end && <span className="text-xs font-medium text-danger-ink">{errs.end}</span>}
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-semibold text-ink-2">Send the pass by</span>
        <ChoiceChips<NotifyChannel>
          value={f.notify}
          onChange={(v) => set("notify", v)}
          options={[
            { id: "Email", label: "Email" },
            { id: "SMS", label: "SMS" },
          ]}
        />
      </div>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3.5">
        <input type="checkbox" checked={f.recurring} onChange={() => set("recurring", !f.recurring)} className="mt-px size-[18px] accent-brand" />
        <span className="flex flex-col gap-0.5">
          <span className="text-sm font-semibold">Recurring visitor</span>
          <span className="text-xs text-muted">The same code works at this time every weekday, e.g. for cleaners or contractors.</span>
        </span>
      </label>
    </Drawer>
  );
}
