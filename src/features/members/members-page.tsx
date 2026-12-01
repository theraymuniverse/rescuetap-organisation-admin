"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { EmptyState, ErrorState, Spinner, TableSkeleton, usePageState } from "@/components/ui/page-state";
import {
  Avatar,
  FactList,
  Field,
  FormErrorSummary,
  FullBanner,
  PageHeader,
  PiiToggle,
  SearchBox,
  Segmented,
  StatTile,
  StatusPill,
  TextInput,
  UsageTile,
  type StatusStyle,
} from "@/components/ui/controls";
import { ConfirmDialog, Drawer } from "@/components/ui/overlay";
import { useToast } from "@/components/ui/toast";
import { selectSeatsUsed, useDb } from "@/lib/api/db";
import { members as api, type InviteInput } from "@/lib/api";
import { CSV_READY, MEMBER_SEATS, type Member, type MemberRole, type MemberStatus } from "@/lib/mock/members";
import { EMAIL_RE, maskWord } from "@/lib/format";

const AV = ["#DE2A32", "#B54708", "#067647", "#475467", "#C4320A", "#912018", "#0E7090"];
const ST: Record<MemberStatus, StatusStyle> = {
  active: { label: "Active", bg: "#ECFDF3", fg: "#067647", dot: "#12B76A" },
  invited: { label: "Invited", bg: "#FFFAEB", fg: "#B54708", dot: "#F5A30B" },
  deactivated: { label: "Deactivated", bg: "#F2F4F7", fg: "#475467", dot: "#98A2B3" },
};
const GRID = "grid grid-cols-[minmax(240px,2fr)_150px_90px_120px_110px_110px_132px] gap-3";
const PER_PAGE = 10;

type Tab = "all" | MemberStatus;
type DrawerState = null | "invite" | "import" | { view: number };

export function MembersPage({ initialQuery = "" }: { initialQuery?: string }) {
  const { view, retry, retrying } = usePageState();
  const toast = useToast();
  const M = useDb((s) => s.members);
  const hide = useDb((s) => s.hidePii);
  const counted = useDb(selectSeatsUsed);
  const [forceFull, setForceFull] = useState(false);
  const [tab, setTab] = useState<Tab>("all");
  const [q, setQ] = useState(initialQuery);
  const [page, setPage] = useState(0);
  const [drawer, setDrawer] = useState<DrawerState>(null);
  const [fresh, setFresh] = useState<number[]>([]);
  const [cfId, setCfId] = useState<number | null>(null);

  useEffect(() => {
    setForceFull(new URLSearchParams(window.location.search).get("state") === "full");
  }, []);

  const seatsUsed = forceFull ? MEMBER_SEATS : counted;
  const seatsLeft = Math.max(0, MEMBER_SEATS - seatsUsed);
  const full = seatsLeft === 0;
  const n = (s: MemberStatus) => M.filter((m) => m.status === s).length;

  const nameOf = (m: Member) => (hide ? `${maskWord(m.first)} ${maskWord(m.last)}` : `${m.first} ${m.last}`);
  const av = (m: Member) => (hide || m.status === "deactivated" ? "#98A2B3" : AV[m.id % AV.length]);
  const ini = (m: Member) => (hide ? "••" : m.first[0] + m.last[0]);
  const phone = (m: Member) => (hide ? `+234 ••• ••${m.phone.slice(-2)}` : `+234 ${m.phone}`);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    const compact = term.replace(/\s/g, "");
    let out = M.filter((m) => (tab === "all" ? true : m.status === tab));
    if (term)
      out = out.filter(
        (m) =>
          `${m.first} ${m.last} ${m.email} ${m.phone.replace(/\s/g, "")}`.toLowerCase().includes(compact) ||
          `${m.first} ${m.last}`.toLowerCase().includes(term),
      );
    return [...out].sort((a, b) => Number(fresh.includes(b.id)) - Number(fresh.includes(a.id)));
  }, [M, tab, q, fresh]);

  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const pg = Math.min(page, pages - 1);
  const rows = list.slice(pg * PER_PAGE, pg * PER_PAGE + PER_PAGE);

  const sel = drawer && typeof drawer === "object" ? M.find((m) => m.id === drawer.view) : undefined;
  const cm = M.find((m) => m.id === cfId);

  return (
    <>
      <PageHeader
        title="Members"
        subtitle="People in your organization who can raise SOS alerts and send reports from the RescueTap app."
        actions={
          <>
            <PiiToggle />
            <button type="button" className="btn btn-g" onClick={() => setDrawer("import")} disabled={full}>
              <Icon name="upload" size={17} />
              Import CSV
            </button>
            <button type="button" className="btn btn-p" onClick={() => setDrawer("invite")} disabled={full}>
              <Icon name="plus" size={17} strokeWidth={2.2} />
              Invite member
            </button>
          </>
        }
      />

      {full && view === "live" && (
        <FullBanner href="/settings?tab=seats" cta="Request more seats">
          <b>All {MEMBER_SEATS} seats are in use.</b> Request more seats, or deactivate members who have left.
        </FullBanner>
      )}

      {view === "loading" && <TableSkeleton label="Loading members" />}
      {view === "error" && (
        <ErrorState title="We couldn't load your members" body="Members can still raise SOS alerts. Only this list is affected." onRetry={retry} retrying={retrying} />
      )}
      {view === "empty" && (
        <EmptyState
          icon="users"
          title="Invite your first members"
          body="Members get the RescueTap app with your organization's subscription paid. Invite people one at a time, or upload a CSV of up to 50."
        >
          <button type="button" className="btn btn-g" onClick={() => setDrawer("import")}>
            Import CSV
          </button>
          <button type="button" className="btn btn-p" onClick={() => setDrawer("invite")}>
            Invite member
          </button>
        </EmptyState>
      )}

      {view === "live" && (
        <>
          <section aria-label="Summary" className="flex flex-wrap gap-3.5">
            <UsageTile
              label="Seats"
              used={seatsUsed}
              total={MEMBER_SEATS}
              line={full ? "No seats left" : `${seatsLeft} seats left · deactivated members don’t count`}
            />
            <StatTile value={n("active")} label="Active" sub="Using the app" bg="#ECFDF3" fg="#067647" />
            <StatTile value={n("invited")} label="Pending invites" sub="Haven’t signed in yet" bg="#FFFAEB" fg="#B54708" />
            <StatTile value={n("deactivated")} label="Deactivated" sub="Don’t use a seat" bg="#F2F4F7" fg="#344054" />
          </section>

          <section aria-label="Member list" className="card flex flex-col gap-3.5 p-[18px]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Segmented<Tab>
                value={tab}
                onChange={(t) => {
                  setTab(t);
                  setPage(0);
                }}
                options={[
                  { id: "all", label: "All", count: M.length },
                  { id: "active", label: "Active", count: n("active") },
                  { id: "invited", label: "Invited", count: n("invited") },
                  { id: "deactivated", label: "Deactivated", count: n("deactivated") },
                ]}
              />
              <SearchBox
                value={q}
                onChange={(v) => {
                  setQ(v);
                  setPage(0);
                }}
                placeholder="Name, email or phone"
                label="Search members"
                className="min-w-[200px] flex-[0_1_300px]"
              />
            </div>
            <div className="overflow-x-auto">
              <div className="flex min-w-[900px] flex-col">
                <div className={`${GRID} rounded-[10px] bg-panel px-3 py-2.5 text-[11px] font-bold tracking-[0.04em] text-subtle`}>
                  <span>MEMBER</span>
                  <span>PHONE</span>
                  <span>ROLE</span>
                  <span>STATUS</span>
                  <span>JOINED</span>
                  <span>LAST ACTIVE</span>
                  <span className="text-right">ACTIONS</span>
                </div>
                {rows.map((m) => {
                  const isNew = fresh.includes(m.id);
                  return (
                    <div
                      key={m.id}
                      className={`${GRID} row-hover items-center border-b border-row px-3 py-[11px]`}
                      style={{ background: isNew ? "#FFF7F7" : undefined, opacity: m.status === "deactivated" ? 0.7 : 1 }}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Avatar text={ini(m)} bg={av(m)} />
                        <span className="flex min-w-0 flex-col">
                          <span className="flex items-center gap-1.5 truncate text-sm font-semibold">
                            {nameOf(m)}
                            {isNew && <span className="rounded-md bg-brand-soft px-1.5 py-px text-[10px] font-bold text-brand">NEW</span>}
                          </span>
                          <span className="truncate text-xs text-muted">{hide ? m.email.slice(0, 2) + "*****@e*****.com" : m.email}</span>
                        </span>
                      </span>
                      <span className="text-[13px] text-ink-2 tabular-nums">{phone(m)}</span>
                      <span
                        className={`justify-self-start rounded-md px-2 py-[3px] text-[11px] font-bold ${
                          m.role === "Admin" ? "bg-brand-soft text-brand" : "bg-row text-ink-2"
                        }`}
                      >
                        {m.role}
                      </span>
                      <span className="flex flex-col items-start gap-[3px]">
                        <StatusPill st={ST[m.status]} size="md" />
                        {m.status === "invited" && <span className="text-[11px] text-muted">Expires in 5 days</span>}
                      </span>
                      <span className="text-[13px] text-ink-2">{m.joined}</span>
                      <span className="text-[13px] text-muted">{m.seen}</span>
                      <span className="flex justify-end gap-1.5">
                        {m.status === "invited" && (
                          <button
                            type="button"
                            className="btn btn-g !h-[34px] !rounded-[10px] !px-3 !text-xs"
                            onClick={async () => {
                              await api.resend(m.id);
                              toast("Invite sent again", `Email and SMS sent to ${hide ? "the member" : `${m.first} ${m.last}`}`);
                            }}
                          >
                            Resend
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-g size-[34px] !rounded-[10px] !p-0"
                          aria-label={`View ${m.first} ${m.last}`}
                          onClick={() => setDrawer({ view: m.id })}
                        >
                          <Icon name="eye" size={16} />
                        </button>
                      </span>
                    </div>
                  );
                })}
                {rows.length === 0 && (
                  <div className="flex flex-col items-center gap-1.5 px-3 py-10 text-center">
                    <span className="text-sm font-semibold">No members match</span>
                    <span className="text-[13px] text-muted">Try another name, email or phone number.</span>
                  </div>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2.5 text-[13px] text-muted">
              <span>{list.length ? `Showing ${pg * PER_PAGE + 1}–${Math.min(list.length, pg * PER_PAGE + PER_PAGE)} of ${list.length}` : "No results"}</span>
              <div className="flex gap-1.5">
                <button type="button" className="btn btn-g !h-[34px] !rounded-[10px] !px-3 !text-xs" onClick={() => setPage(Math.max(0, pg - 1))} disabled={pg === 0}>
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-g !h-[34px] !rounded-[10px] !px-3 !text-xs"
                  onClick={() => setPage(Math.min(pages - 1, pg + 1))}
                  disabled={pg >= pages - 1}
                >
                  Next
                </button>
              </div>
            </div>
          </section>
        </>
      )}

      {drawer === "invite" && (
        <InviteDrawer
          all={M}
          seatsLeft={seatsLeft}
          onClose={() => setDrawer(null)}
          onDone={(m) => {
            setDrawer(null);
            setFresh((f) => [...f, m.id]);
            setTab("all");
            setPage(0);
            toast("Invite sent", `${m.first} ${m.last} will get an email and SMS · ${seatsLeft - 1} seats left`);
          }}
        />
      )}

      {drawer === "import" && (
        <ImportDrawer
          seatsLeft={seatsLeft}
          hide={hide}
          onClose={() => setDrawer(null)}
          onDone={(added) => {
            setDrawer(null);
            setFresh(added.map((a) => a.id));
            setTab("invited");
            setPage(0);
            const waiting = CSV_READY.length - added.length;
            toast(`${added.length} members invited`, `2 rows skipped${waiting ? ` · ${waiting} waiting for seats` : ""}`);
          }}
        />
      )}

      <Drawer
        open={!!sel}
        onClose={() => setDrawer(null)}
        title="Member details"
        width={540}
        footer={
          sel && (
            <>
              {sel.status !== "deactivated" ? (
                <button type="button" className="btn btn-g !text-danger-ink" onClick={() => setCfId(sel.id)}>
                  {sel.status === "invited" ? "Withdraw invite" : "Deactivate"}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-g !text-ok-ink"
                  disabled={full}
                  onClick={async () => {
                    await api.reactivate(sel.id);
                    toast("Member reactivated", `${sel.first} ${sel.last} can use RescueTap again · 1 seat used`);
                  }}
                >
                  Reactivate
                </button>
              )}
              <button type="button" className="btn btn-p" onClick={() => setDrawer(null)}>
                Done
              </button>
            </>
          )
        }
      >
        {sel && (
          <>
            <div className="flex items-center gap-3.5">
              <Avatar text={ini(sel)} bg={av(sel)} size={56} />
              <span className="flex flex-col items-start gap-1">
                <span className="text-lg font-bold">{nameOf(sel)}</span>
                <StatusPill st={ST[sel.status]} />
              </span>
            </div>
            <div className="flex gap-2.5">
              <div className="flex flex-1 flex-col gap-1 rounded-xl bg-panel p-3.5">
                <span className="text-xs text-muted">SOS alerts this month</span>
                <span className="text-xl font-bold">{sel.alerts}</span>
              </div>
              <div className="flex flex-1 flex-col gap-1 rounded-xl bg-panel p-3.5">
                <span className="text-xs text-muted">Reports this month</span>
                <span className="text-xl font-bold">{sel.reports}</span>
              </div>
            </div>
            <FactList
              facts={[
                ["Email", hide ? "••••••" : sel.email],
                ["Phone", phone(sel)],
                ["Joined", sel.joined],
                ["Last active", sel.seen],
                ["App", sel.status === "invited" ? "Not installed yet" : "Android · v3.4.1"],
              ]}
            />
            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-semibold text-ink-2">Role</span>
              <fieldset disabled={sel.status === "deactivated"} className="m-0 self-start border-0 p-0">
                <Segmented<MemberRole>
                  size="sm"
                  value={sel.role}
                  onChange={async (r) => {
                    if (r === sel.role) return;
                    await api.setRole(sel.id, r);
                    toast("Role updated", `${sel.first} ${sel.last} is now ${r === "Admin" ? "an admin" : "a member"}`);
                  }}
                  options={[
                    { id: "Member", label: "Member" },
                    { id: "Admin", label: "Admin" },
                  ]}
                />
              </fieldset>
              <span className="text-xs text-muted">Admins can sign in to this dashboard and respond to emergencies.</span>
            </div>
          </>
        )}
      </Drawer>

      <ConfirmDialog
        open={!!cm}
        onClose={() => setCfId(null)}
        icon="userPlus"
        title={cm ? (cm.status === "invited" ? `Withdraw ${cm.first}’s invite?` : `Deactivate ${cm.first} ${cm.last}?`) : ""}
        body={
          cm &&
          (cm.status === "invited"
            ? "Their invite link will stop working and the seat is freed."
            : "They’ll be signed out of RescueTap and can’t raise SOS alerts through your organization. Their past alerts stay in your records. This frees 1 seat.")
        }
        confirmLabel={cm?.status === "invited" ? "Withdraw invite" : "Deactivate"}
        onConfirm={async () => {
          if (!cm) return;
          setCfId(null);
          if (cm.status === "invited") {
            setDrawer(null);
            await api.withdraw(cm.id);
            toast("Invite withdrawn", `${cm.first} ${cm.last} · 1 seat freed`, "neutral");
          } else {
            await api.deactivate(cm.id);
            toast(`${cm.first} ${cm.last} deactivated`, "1 seat freed", "neutral");
          }
        }}
      />
    </>
  );
}

type InviteErrs = Partial<Record<keyof InviteInput, string>>;

function validateInvite(f: InviteInput, all: Member[]): InviteErrs {
  const e: InviteErrs = {};
  if (!f.first.trim()) e.first = "Enter a first name";
  if (!f.last.trim()) e.last = "Enter a last name";
  const em = f.email.trim().toLowerCase();
  if (!em) e.email = "Enter an email address";
  else if (!EMAIL_RE.test(em)) e.email = "Enter a valid email address";
  else if (all.find((m) => m.email === em)) e.email = "This email already belongs to a member";
  const d = f.phone.replace(/\D/g, "").replace(/^0/, "");
  if (!d) e.phone = "Enter a phone number";
  else if (d.length !== 10) e.phone = "Use 10 digits after +234, e.g. 803 555 0142";
  else if (all.find((m) => m.phone.replace(/\D/g, "") === d)) e.phone = "This phone number is already used by a member";
  return e;
}

function InviteDrawer({ all, seatsLeft, onClose, onDone }: { all: Member[]; seatsLeft: number; onClose: () => void; onDone: (m: Member) => void }) {
  const [f, setF] = useState<InviteInput>({ first: "", last: "", email: "", phone: "", role: "Member" });
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const errs = tried ? validateInvite(f, all) : {};
  const set = <K extends keyof InviteInput>(k: K, v: InviteInput[K]) => setF((s) => ({ ...s, [k]: v }));

  const submit = async () => {
    if (Object.keys(validateInvite(f, all)).length) {
      setTried(true);
      return;
    }
    setSaving(true);
    const m = await api.invite(f);
    setSaving(false);
    onDone(m);
  };

  const field = (k: "first" | "last" | "email" | "phone", label: string, ph: string, type = "text") => (
    <Field label={label} error={errs[k]} className="flex-[1_1_210px]">
      <TextInput type={type} value={f[k]} onChange={(e) => set(k, e.target.value)} placeholder={ph} invalid={!!errs[k]} />
    </Field>
  );

  return (
    <Drawer
      open
      onClose={onClose}
      title="Invite a member"
      width={540}
      footer={
        <>
          <span />
          <div className="flex gap-2.5">
            <button type="button" className="btn btn-g" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn btn-p" onClick={submit} disabled={saving}>
              {saving && <Spinner />}
              {saving ? "Sending invite…" : "Send invite"}
            </button>
          </div>
        </>
      }
    >
      <p className="m-0 text-sm leading-normal text-muted">
        They&apos;ll get an email and SMS with a link to download RescueTap and sign in. Their subscription is paid by your organization.{" "}
        <b className="text-ink">{seatsLeft} seats left.</b>
      </p>
      <FormErrorSummary count={Object.keys(errs).length} noun="send the invite" />
      <div className="flex flex-wrap gap-3.5">
        {field("first", "First name", "John")}
        {field("last", "Last name", "Doe")}
        {field("email", "Email", "name@example.com", "email")}
        {field("phone", "Phone (+234)", "803 555 0142", "tel")}
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-semibold text-ink-2">Role</span>
        {(
          [
            ["Member", "Uses the RescueTap app to raise SOS alerts and send reports."],
            ["Admin", "Also signs in to this dashboard and responds to emergencies."],
          ] as [MemberRole, string][]
        ).map(([r, sub]) => {
          const on = f.role === r;
          return (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => set("role", r)}
              className={`flex items-start gap-3 rounded-xl border p-3.5 text-left ${on ? "border-brand bg-brand-tint" : "border-line-2 bg-white"}`}
            >
              <span
                className="mt-px size-[18px] flex-none rounded-full bg-white"
                style={{ border: on ? "5px solid #DE2A32" : "1.5px solid #D0D5DD" }}
              />
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-bold">{r}</span>
                <span className="text-xs text-muted">{sub}</span>
              </span>
            </button>
          );
        })}
      </div>
    </Drawer>
  );
}

function ImportDrawer({ seatsLeft, hide, onClose, onDone }: { seatsLeft: number; hide: boolean; onClose: () => void; onDone: (m: Member[]) => void }) {
  const toast = useToast();
  const [step, setStep] = useState<"upload" | "review">("upload");
  const [country, setCountry] = useState("+234");
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [fileName, setFileName] = useState("members-november.csv");
  const importN = Math.min(CSV_READY.length, seatsLeft);
  const stepIdx = step === "upload" ? 0 : 1;

  const parse = async (name?: string) => {
    if (name) setFileName(name);
    setParsing(true);
    await api.parseCsv();
    setParsing(false);
    setStep("review");
  };

  return (
    <Drawer
      open
      onClose={onClose}
      title="Import members from CSV"
      width={540}
      footer={
        <>
          <span />
          <div className="flex gap-2.5">
            <button type="button" className="btn btn-g" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-p"
              disabled={step !== "review" || importing || importN === 0}
              onClick={async () => {
                setImporting(true);
                const added = await api.importReady(importN);
                setImporting(false);
                onDone(added);
              }}
            >
              {importing && <Spinner />}
              {importing ? "Inviting…" : step === "review" ? `Invite ${importN} member${importN === 1 ? "" : "s"}` : "Invite members"}
            </button>
          </div>
        </>
      }
    >
      <ol className="m-0 flex list-none gap-2 p-0 text-xs font-semibold">
        {["Upload", "Review", "Invite"].map((l, i) => (
          <li key={l} className="flex flex-1 flex-col gap-1.5" style={{ color: i <= stepIdx ? "#101828" : "#475467" }}>
            <span className="h-1 rounded-sm" style={{ background: i <= stepIdx ? "#DE2A32" : "#E4E7EC" }} />
            {l}
          </li>
        ))}
      </ol>

      {step === "upload" && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-3.5">
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-bold">1. Get the template</span>
              <span className="text-xs text-muted">Columns: First name, Last name, Email, Phone</span>
            </span>
            <a
              className="btn btn-g !h-[34px] !rounded-[10px] !px-3 !text-xs"
              download="rescuetap-members-template.csv"
              href={`data:text/csv;charset=utf-8,${encodeURIComponent("First name,Last name,Email,Phone\n")}`}
              onClick={() => toast("Template downloaded", "rescuetap-members-template.csv")}
            >
              Download template
            </a>
          </div>
          <Field label="2. Country code for the phone numbers">
            <select className="inp !h-11" value={country} onChange={(e) => setCountry(e.target.value)}>
              <option value="+234">Nigeria (+234)</option>
              <option value="+233">Ghana (+233)</option>
              <option value="+254">Kenya (+254)</option>
            </select>
          </Field>
          <span className="text-[13px] font-semibold text-ink-2">3. Upload your file</span>
          <label
            className={`flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-[1.5px] border-dashed border-line-3 bg-panel px-4 py-8 text-[13px] text-muted hover:border-brand hover:bg-brand-tint ${
              parsing ? "pointer-events-none" : ""
            }`}
          >
            {parsing ? (
              <>
                <span className="spin spin-dark !size-[26px] !border-t-brand" aria-hidden="true" />
                <span className="font-semibold text-ink">Checking {fileName}…</span>
              </>
            ) : (
              <>
                <Icon name="upload" size={28} />
                <span>
                  <b className="text-brand">Choose a CSV file</b> or drag it here
                </span>
                <span className="text-xs">Up to 50 members per file · emails and phones must be unique</span>
              </>
            )}
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only-x"
              disabled={parsing}
              onChange={(e) => {
                const fl = e.target.files?.[0];
                if (fl) parse(fl.name);
              }}
            />
          </label>
          <button type="button" className="self-start text-xs font-semibold text-brand" onClick={() => parse()} disabled={parsing}>
            No file handy? Use the sample CSV
          </button>
        </div>
      )}

      {step === "review" && (
        <div className="flex flex-col gap-3.5">
          <div className="flex items-center gap-3 rounded-xl border border-line px-3.5 py-3">
            <span className="flex size-9 items-center justify-center rounded-[10px] bg-ok-soft text-[10px] font-extrabold text-ok-ink">CSV</span>
            <span className="flex flex-1 flex-col gap-0.5">
              <span className="text-[13px] font-bold">{fileName}</span>
              <span className="text-xs text-muted">12 rows · phone numbers use {country}</span>
            </span>
            <button type="button" className="btn btn-g !h-[34px] !rounded-[10px] !px-3 !text-xs" onClick={() => setStep("upload")}>
              Change file
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex h-7 items-center rounded-full bg-ok-soft px-2.5 text-xs font-bold text-ok-ink">{CSV_READY.length} ready</span>
            <span className="inline-flex h-7 items-center rounded-full bg-danger-soft px-2.5 text-xs font-bold text-danger-ink">2 need fixing</span>
          </div>
          <div className="flex flex-col overflow-hidden rounded-xl border border-[#FECDCA]">
            <div className="bg-danger-soft px-3.5 py-2.5 text-xs font-bold text-[#912018]">These rows will be skipped</div>
            <div className="flex gap-3 border-t border-[#FEE4E2] px-3.5 py-2.5 text-[13px]">
              <span className="w-[52px] text-muted">Row 4</span>
              <span className="flex-1">
                Tunde Ade · <b>&quot;tunde.ade@&quot;</b> isn&apos;t a complete email
              </span>
            </div>
            <div className="flex gap-3 border-t border-[#FEE4E2] px-3.5 py-2.5 text-[13px]">
              <span className="w-[52px] text-muted">Row 9</span>
              <span className="flex-1">
                Rita Okeke · phone <b>803 412 5512</b> already belongs to Hauwa Musa
              </span>
            </div>
          </div>
          {seatsLeft < CSV_READY.length && (
            <div className="flex gap-2.5 rounded-xl border border-[#FEDF89] bg-warn-soft px-3.5 py-3 text-[13px] leading-normal text-[#7A2E0E]">
              <Icon name="alert" className="mt-px flex-none" />
              <span>
                You have <b>{seatsLeft} seats left</b>, so we&apos;ll invite the first {importN} ready members.{" "}
                <Link href="/settings?tab=seats" className="font-bold text-brand">
                  Request more seats
                </Link>{" "}
                to add the rest.
              </span>
            </div>
          )}
          <div className="flex flex-col rounded-xl border border-line">
            <div className="rounded-t-xl bg-panel px-3.5 py-2.5 text-xs font-bold text-muted">Preview · first 5 ready rows</div>
            {CSV_READY.slice(0, 5).map(([fn, ln]) => {
              const nm = `${fn} ${ln}`;
              const em = `${fn}.${ln}`.toLowerCase() + "@example.com";
              return (
                <div key={nm} className="flex justify-between gap-3 border-t border-row px-3.5 py-[9px] text-[13px]">
                  <span className="font-semibold">{hide ? maskWord(nm) : nm}</span>
                  <span className="text-muted">{hide ? em.slice(0, 2) + "*****" : em}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Drawer>
  );
}
