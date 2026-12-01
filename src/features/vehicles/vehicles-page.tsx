"use client";

import { useMemo, useState } from "react";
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
  QrGrid,
  SearchBox,
  Segmented,
  StatTile,
  TextArea,
  TextInput,
  UsageTile,
} from "@/components/ui/controls";
import { ConfirmDialog, Drawer } from "@/components/ui/overlay";
import { useToast } from "@/components/ui/toast";
import { useDb } from "@/lib/api/db";
import { drivers as api, normPlate, type DriverInput } from "@/lib/api";
import { DRIVER_SLOTS } from "@/lib/mock/drivers";
import { EMAIL_RE, maskWord } from "@/lib/format";
import type { Driver, DriverType } from "@/lib/types";

const AV = ["#DE2A32", "#B54708", "#067647", "#475467", "#C4320A", "#912018"];
const GRID = "grid grid-cols-[minmax(220px,1.6fr)_110px_minmax(150px,1.1fr)_110px_100px_120px_176px] gap-3";

type Tab = "all" | "active" | "blacklisted";
type DrawerState = null | { kind: "add" } | { kind: "edit"; id: number } | { kind: "view"; id: number };

const BLANK: DriverInput = { first: "", last: "", email: "", phone: "", address: "", type: "Residential", vehicle: "", year: "", plate: "", reg: "", p1: "", p2: "" };

export function VehiclesPage({ initialQuery = "" }: { initialQuery?: string }) {
  const { view, retry, retrying } = usePageState();
  const toast = useToast();
  const D = useDb((s) => s.drivers);
  const hide = useDb((s) => s.hidePii);
  const [tab, setTab] = useState<Tab>("all");
  const [q, setQ] = useState(initialQuery);
  const [drawer, setDrawer] = useState<DrawerState>(null);
  const [fresh, setFresh] = useState<number | null>(null);
  const [cf, setCf] = useState<null | { kind: "block" | "restore"; id: number }>(null);
  const [reason, setReason] = useState("");
  const [reasonTried, setReasonTried] = useState(false);

  const count = D.length;
  const full = count >= DRIVER_SLOTS;
  const nBlack = D.filter((x) => x.status === "blacklisted").length;
  const nameOf = (x: Driver) => (hide ? `${maskWord(x.first)} ${maskWord(x.last)}` : `${x.first} ${x.last}`);
  const ini = (x: Driver) => (hide ? "••" : x.first[0] + x.last[0]);
  const av = (x: Driver) => (hide ? "#98A2B3" : AV[x.id % AV.length]);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    let list = D.filter((x) => (tab === "all" ? true : x.status === tab));
    if (term) list = list.filter((x) => `${x.first} ${x.last} ${x.plate} ${x.vehicle} ${x.reg}`.toLowerCase().includes(term));
    return list;
  }, [D, tab, q]);

  const openAdd = () => setDrawer({ kind: "add" });
  const askBlock = (id: number) => {
    setCf({ kind: "block", id });
    setReason("");
    setReasonTried(false);
  };
  const selId = drawer && drawer.kind !== "add" ? drawer.id : null;
  const sel = D.find((x) => x.id === selId);
  const cfD = cf ? D.find((x) => x.id === cf.id) : undefined;
  const showEmpty = view === "empty" || (view === "live" && D.length === 0);
  const left = DRIVER_SLOTS - count;

  return (
    <>
      <PageHeader
        title="Vehicles"
        subtitle="Drivers and vehicles allowed through your gates. Each driver gets a QR code to show at the gate."
        actions={
          <>
            <PiiToggle />
            <button type="button" className="btn btn-p" onClick={openAdd} disabled={full} title={full ? "All driver slots are in use" : "Register a new driver"}>
              <Icon name="plus" size={17} strokeWidth={2.2} />
              Add driver
            </button>
          </>
        }
      />

      {full && view === "live" && (
        <FullBanner href="/settings?tab=seats" cta="Request more slots">
          <b>All {DRIVER_SLOTS} driver slots are in use.</b> Request more slots, or remove a driver you no longer need.
        </FullBanner>
      )}

      {view === "loading" && <TableSkeleton tiles={3} rows={4} label="Loading vehicles" />}
      {view === "error" && (
        <ErrorState
          title="We couldn't load your drivers"
          body="This is usually a brief connection problem. Your drivers' QR codes still work at the gate."
          onRetry={retry}
          retrying={retrying}
        />
      )}
      {showEmpty && (
        <EmptyState
          icon="car"
          title="No drivers registered yet"
          body={`Register residents, staff or shuttle drivers so the gate team can scan their QR code instead of writing down plate numbers. You have ${DRIVER_SLOTS} driver slots.`}
        >
          <button type="button" className="btn btn-p" onClick={openAdd}>
            Add your first driver
          </button>
        </EmptyState>
      )}

      {view === "live" && D.length > 0 && (
        <>
          <section aria-label="Summary" className="flex flex-wrap gap-3.5">
            <UsageTile
              label="Driver slots"
              used={count}
              total={DRIVER_SLOTS}
              line={full ? "No slots left. Request more in Settings." : `${left} slot${left === 1 ? "" : "s"} left on your plan`}
              className="!flex-[1_1_220px]"
            />
            <StatTile value={count - nBlack} label="Active" sub="Can drive in" bg="#ECFDF3" fg="#067647" />
            <StatTile value={nBlack} label="Blacklisted" sub="Stopped at the gate" bg="#FEF3F2" fg="#B42318" />
          </section>

          <section aria-label="Drivers" className="card flex flex-col gap-3.5 p-[18px]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Segmented<Tab>
                value={tab}
                onChange={setTab}
                options={[
                  { id: "all", label: "All", count },
                  { id: "active", label: "Active", count: count - nBlack },
                  { id: "blacklisted", label: "Blacklisted", count: nBlack },
                ]}
              />
              <SearchBox value={q} onChange={setQ} placeholder="Name, plate or vehicle" label="Search drivers" className="min-w-[200px] flex-[0_1_300px]" />
            </div>
            <div className="overflow-x-auto">
              <div className="flex min-w-[940px] flex-col">
                <div className={`${GRID} rounded-[10px] bg-panel px-3 py-2.5 text-[11px] font-bold tracking-[0.04em] text-subtle`}>
                  <span>DRIVER</span>
                  <span>TYPE</span>
                  <span>VEHICLE</span>
                  <span>PLATE</span>
                  <span>REG. NO.</span>
                  <span>STATUS</span>
                  <span className="text-right">ACTIONS</span>
                </div>
                {rows.map((x) => {
                  const bl = x.status === "blacklisted";
                  const fullName = `${x.first} ${x.last}`;
                  return (
                    <div key={x.id} className={`${GRID} row-hover items-center border-b border-row p-3`} style={{ background: fresh === x.id ? "#FFF7F7" : undefined }}>
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Avatar text={ini(x)} bg={av(x)} size={38} />
                        <span className="flex min-w-0 flex-col">
                          <span className="flex items-center gap-1.5 truncate text-sm font-semibold">
                            {nameOf(x)}
                            {fresh === x.id && <span className="rounded-md bg-brand-soft px-1.5 py-px text-[10px] font-bold text-brand">NEW</span>}
                          </span>
                          <span className="truncate text-xs text-muted">{hide ? x.email.slice(0, 2) + "*****@e*****.com" : x.email}</span>
                        </span>
                      </span>
                      <span className="text-[13px] text-ink-2">{x.type}</span>
                      <span className="flex flex-col gap-0.5">
                        <span className="text-[13px] text-ink-2">{x.vehicle}</span>
                        <span className="text-xs text-muted">{x.year}</span>
                      </span>
                      <span className="justify-self-start rounded-md border border-line-3 bg-white px-2 py-1 text-xs font-bold tracking-[0.04em] whitespace-nowrap">{x.plate}</span>
                      <span className="text-[13px] text-ink-2">{x.reg}</span>
                      <span className="flex flex-col items-start gap-[3px]">
                        <span
                          className="inline-flex h-6 items-center gap-[5px] rounded-full px-[9px] text-[11px] font-bold"
                          style={{ background: bl ? "#912018" : "#ECFDF3", color: bl ? "#FFFFFF" : "#067647" }}
                        >
                          <span className="size-1.5 rounded-full" style={{ background: bl ? "#FDA29B" : "#12B76A" }} />
                          {bl ? "Blacklisted" : "Active"}
                        </span>
                        <span className="text-[11px] text-muted">{bl ? `Since ${x.blockedOn}` : `Added ${x.added}`}</span>
                      </span>
                      <span className="flex justify-end gap-1.5">
                        <IconBtn icon="eye" label={`View ${fullName}`} title="View details" onClick={() => setDrawer({ kind: "view", id: x.id })} />
                        <IconBtn icon="edit" label={`Edit ${fullName}`} title="Edit" onClick={() => setDrawer({ kind: "edit", id: x.id })} />
                        <IconBtn icon="qr" label={`Download QR code for ${fullName}`} title="Download QR code" onClick={() => toast("QR code downloaded", `${api.code(x.id)}.png · ${fullName}`)} />
                        {bl ? (
                          <IconBtn icon="rotate" label={`Restore ${fullName}`} title="Restore access" className="!text-ok-ink" onClick={() => setCf({ kind: "restore", id: x.id })} />
                        ) : (
                          <IconBtn icon="ban" label={`Blacklist ${fullName}`} title="Blacklist" className="!text-danger-ink" onClick={() => askBlock(x.id)} />
                        )}
                      </span>
                    </div>
                  );
                })}
                {rows.length === 0 && (
                  <div className="flex flex-col items-center gap-1.5 px-3 py-10 text-center">
                    <span className="text-sm font-semibold">No drivers match</span>
                    <span className="text-[13px] text-muted">Try a different name or plate, or switch tabs.</span>
                  </div>
                )}
              </div>
            </div>
          </section>
        </>
      )}

      {drawer && drawer.kind !== "view" && (
        <DriverForm
          key={drawer.kind === "edit" ? drawer.id : "add"}
          editing={drawer.kind === "edit" ? sel : undefined}
          all={D}
          onClose={() => setDrawer(null)}
          onSaved={(d, isEdit) => {
            if (isEdit) {
              setDrawer({ kind: "view", id: d.id });
              toast("Changes saved", `${d.first} ${d.last}’s details are up to date`);
            } else {
              setDrawer(null);
              setFresh(d.id);
              setTab("all");
              toast("Driver added", `${d.first} ${d.last} · QR code ${api.code(d.id)} emailed to them`);
            }
          }}
        />
      )}

      <Drawer
        open={drawer?.kind === "view" && !!sel}
        onClose={() => setDrawer(null)}
        title="Driver details"
        width={560}
        footer={
          sel && (
            <>
              {sel.status === "blacklisted" ? (
                <button type="button" className="btn btn-g !text-ok-ink" onClick={() => setCf({ kind: "restore", id: sel.id })}>
                  Restore access
                </button>
              ) : (
                <button type="button" className="btn btn-g !text-danger-ink" onClick={() => askBlock(sel.id)}>
                  Blacklist driver
                </button>
              )}
              <div className="flex gap-2.5">
                <button type="button" className="btn btn-g" onClick={() => setDrawer({ kind: "edit", id: sel.id })}>
                  Edit
                </button>
                <button type="button" className="btn btn-p" onClick={() => setDrawer(null)}>
                  Done
                </button>
              </div>
            </>
          )
        }
      >
        {sel && (
          <>
            {sel.status === "blacklisted" && (
              <div role="status" className="rounded-xl bg-[#912018] px-3.5 py-3 text-[13px] leading-normal text-white">
                <b>Blacklisted.</b> {sel.reason} Since {sel.blockedOn || "today"}.
              </div>
            )}
            <div className="flex items-center gap-3.5">
              <Avatar text={ini(sel)} bg={av(sel)} size={56} />
              <span className="flex flex-col gap-0.5">
                <span className="text-lg font-bold">{nameOf(sel)}</span>
                <span className="text-[13px] text-muted">
                  {sel.type} driver · {api.code(sel.id)}
                </span>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-[18px] rounded-2xl border border-line p-[18px]">
              <QrGrid code={api.code(sel.id)} faded={sel.status === "blacklisted"} label={`QR code ${api.code(sel.id)}`} />
              <div className="flex flex-[1_1_200px] flex-col gap-2">
                <span className="text-sm font-bold">Gate QR code</span>
                <span className="text-[13px] leading-normal text-muted">
                  {sel.status === "blacklisted"
                    ? 'This code is switched off. The gate will show "Do not admit" if it is scanned.'
                    : "The driver shows this at the gate. Gate mode scans it and logs the entry."}
                </span>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn btn-g !h-[34px] !rounded-[10px] !px-3 !text-xs" onClick={() => toast("QR code downloaded", `${api.code(sel.id)}.png`)}>
                    Download QR
                  </button>
                  <button type="button" className="btn btn-g !h-[34px] !rounded-[10px] !px-3 !text-xs" onClick={() => toast("QR code sent", `Emailed to ${hide ? "the driver" : sel.email}`)}>
                    Send to driver
                  </button>
                </div>
              </div>
            </div>
            <FactList
              facts={[
                ["Email", hide ? "••••••" : sel.email],
                ["Phone", hide ? `+234 ••• ••• ••${sel.phone.slice(-2)}` : `+234 ${sel.phone}`],
                ["Address", hide ? "••••••" : sel.address],
                ["Vehicle", `${sel.vehicle} · ${sel.year}`],
                ["Plate", sel.plate],
                ["Registration", sel.reg],
                ["Added", sel.added],
              ]}
            />
          </>
        )}
      </Drawer>

      <ConfirmDialog
        open={!!cfD}
        onClose={() => setCf(null)}
        icon="ban"
        tone={cf?.kind === "restore" ? "ok" : "danger"}
        title={cfD ? (cf?.kind === "block" ? `Blacklist ${cfD.first} ${cfD.last}?` : `Restore ${cfD.first} ${cfD.last}?`) : ""}
        body={
          cfD &&
          (cf?.kind === "block"
            ? `Their QR code stops working right away and the gate will show "Do not admit" for ${cfD.plate}. You can restore access later.`
            : "Their QR code works again and they can drive in as usual.")
        }
        confirmLabel={cf?.kind === "block" ? "Blacklist driver" : "Restore access"}
        onConfirm={async () => {
          if (!cf || !cfD) return;
          if (cf.kind === "block") {
            if (reason.trim().length < 10) {
              setReasonTried(true);
              return;
            }
            setCf(null);
            await api.blacklist(cfD.id, reason.trim());
            toast(`${cfD.first} ${cfD.last} blacklisted`, `Gate mode will stop ${cfD.plate}`, "danger");
          } else {
            setCf(null);
            await api.restore(cfD.id);
            toast("Access restored", `${cfD.first} ${cfD.last} can drive in again`);
          }
        }}
      >
        {cf?.kind === "block" && (
          <Field label="Reason (shown to the gate team)" error={reasonTried && reason.trim().length < 10 ? "Add a short reason (at least 10 characters)" : undefined}>
            <TextArea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Drove in without a pass several times"
              invalid={reasonTried && reason.trim().length < 10}
            />
          </Field>
        )}
      </ConfirmDialog>
    </>
  );
}

function IconBtn({ icon, label, title, onClick, className = "" }: { icon: "eye" | "edit" | "qr" | "ban" | "rotate"; label: string; title: string; onClick: () => void; className?: string }) {
  return (
    <button type="button" className={`btn btn-g size-[34px] !rounded-[10px] !p-0 ${className}`} aria-label={label} title={title} onClick={onClick}>
      <Icon name={icon} size={16} />
    </button>
  );
}

type Errs = Partial<Record<keyof DriverInput, string>>;

function validate(f: DriverInput, all: Driver[], editingId?: number): Errs {
  const e: Errs = {};
  if (!f.first.trim()) e.first = "Enter a first name";
  if (!f.last.trim()) e.last = "Enter a last name";
  if (!f.email.trim()) e.email = "Enter an email so we can send the QR code";
  else if (!EMAIL_RE.test(f.email.trim())) e.email = "Enter a valid email address";
  const d = f.phone.replace(/\D/g, "");
  if (!d) e.phone = "Enter a phone number";
  else if (d.length < 10 || d.length > 11) e.phone = "Use 10 digits after +234";
  if (!f.address.trim()) e.address = "Enter the driver's home address";
  if (!f.vehicle.trim()) e.vehicle = "Enter the make and model, e.g. Toyota Corolla";
  if (!/^(19[89]\d|20[0-2]\d)$/.test(f.year.trim())) e.year = "Enter the 4-digit model year, e.g. 2020";
  const np = normPlate(f.plate);
  if (!np) e.plate = "Enter the plate number";
  else if (!/^[A-Z]{3}\d{2,3}[A-Z]{2}$/.test(np)) e.plate = "Use the Nigerian format, e.g. ABJ 482 KF";
  else {
    const dup = all.find((x) => x.id !== editingId && normPlate(x.plate) === np);
    if (dup) e.plate = `Already registered to ${dup.first} ${dup.last}`;
  }
  if (!f.reg.trim()) e.reg = "Enter the registration number";
  if (!f.p1) e.p1 = "Add a photo of the driver";
  if (!f.p2) e.p2 = "Add a photo of the vehicle";
  return e;
}

function DriverForm({
  editing,
  all,
  onClose,
  onSaved,
}: {
  editing?: Driver;
  all: Driver[];
  onClose: () => void;
  onSaved: (d: Driver, isEdit: boolean) => void;
}) {
  const [f, setF] = useState<DriverInput>(() => {
    if (!editing) return BLANK;
    const { first, last, email, phone, address, type, vehicle, year, plate, reg, p1, p2 } = editing;
    return { first, last, email, phone, address, type, vehicle, year, plate, reg, p1, p2 };
  });
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const errs = tried ? validate(f, all, editing?.id) : {};
  const set = <K extends keyof DriverInput>(k: K, v: DriverInput[K]) => setF((s) => ({ ...s, [k]: v }));

  const submit = async () => {
    if (Object.keys(validate(f, all, editing?.id)).length) {
      setTried(true);
      return;
    }
    setSaving(true);
    if (editing) {
      await api.update(editing.id, f);
      setSaving(false);
      onSaved({ ...editing, ...f }, true);
    } else {
      const d = await api.create(f);
      setSaving(false);
      onSaved(d, false);
    }
  };

  const field = (k: keyof DriverInput, label: string, ph: string, type = "text") => (
    <Field key={k} label={label} error={errs[k]} className="flex-[1_1_210px]">
      <TextInput type={type} value={f[k] as string} onChange={(e) => set(k, e.target.value)} placeholder={ph} invalid={!!errs[k]} />
    </Field>
  );

  return (
    <Drawer
      open
      onClose={onClose}
      width={560}
      title={editing ? "Edit driver" : "Add a driver"}
      footer={
        <>
          <span />
          <div className="flex gap-2.5">
            <button type="button" className="btn btn-g" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn btn-p" onClick={submit} disabled={saving}>
              {saving && <Spinner />}
              {saving ? "Saving…" : editing ? "Save changes" : "Add driver"}
            </button>
          </div>
        </>
      }
    >
      <FormErrorSummary count={Object.keys(errs).length} noun="save this driver" />
      <span className="eyebrow">Driver</span>
      <div className="flex flex-wrap gap-3.5">
        {field("first", "First name", "John")}
        {field("last", "Last name", "Doe")}
        {field("email", "Email", "name@example.com", "email")}
        {field("phone", "Phone (+234)", "803 555 0142", "tel")}
      </div>
      <Field label="Home address" error={errs.address}>
        <TextArea value={f.address} onChange={(e) => set("address", e.target.value)} placeholder="Where the driver lives" invalid={!!errs.address} />
      </Field>
      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-semibold text-ink-2">Driver type</span>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["Residential", "Lives here"],
              ["Staff", "Works here"],
              ["Commercial", "Shuttles, deliveries"],
            ] as [DriverType, string][]
          ).map(([t, sub]) => {
            const on = f.type === t;
            return (
              <button
                key={t}
                type="button"
                aria-pressed={on}
                onClick={() => set("type", t)}
                className={`flex flex-col items-start gap-0.5 rounded-xl border px-3.5 py-2.5 text-left ${on ? "border-brand bg-brand-tint" : "border-line-2 bg-white"}`}
              >
                <span className={`text-[13px] font-bold ${on ? "text-brand" : "text-ink"}`}>{t}</span>
                <span className="text-[11px] text-muted">{sub}</span>
              </button>
            );
          })}
        </div>
      </div>
      <span className="eyebrow mt-1.5">Vehicle</span>
      <div className="flex flex-wrap gap-3.5">
        {field("vehicle", "Make and model", "Toyota Corolla")}
        {field("year", "Model year", "2020")}
        {field("plate", "Plate number", "ABJ 482 KF")}
        {field("reg", "Registration number", "REG-005")}
      </div>
      <div className="flex flex-wrap gap-3.5">
        <PhotoField label="Driver photo" file={f.p1} error={errs.p1} onPick={(n) => set("p1", n)} />
        <PhotoField label="Vehicle photo" file={f.p2} error={errs.p2} onPick={(n) => set("p2", n)} />
      </div>
    </Drawer>
  );
}

function PhotoField({ label, file, error, onPick }: { label: string; file: string; error?: string; onPick: (name: string) => void }) {
  const [tooBig, setTooBig] = useState("");
  return (
    <div className="flex flex-[1_1_210px] flex-col gap-1.5">
      <span className="text-[13px] font-semibold text-ink-2">{label}</span>
      {!file ? (
        <label
          className={`flex h-[110px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[14px] border-[1.5px] border-dashed bg-panel text-xs text-muted hover:border-brand hover:bg-brand-tint ${
            error ? "border-[#F04438]" : "border-line-3"
          }`}
        >
          <Icon name="image" size={22} />
          <span>
            <b className="text-brand">Upload</b> or drag a photo
          </span>
          <span>JPG or PNG, up to 5 MB</span>
          <input
            type="file"
            accept="image/png,image/jpeg"
            className="sr-only-x"
            onChange={(e) => {
              const fl = e.target.files?.[0];
              if (!fl) return;
              if (fl.size > 5 * 1024 * 1024) {
                setTooBig("That photo is over 5 MB. Pick a smaller one.");
                return;
              }
              setTooBig("");
              onPick(fl.name);
            }}
          />
        </label>
      ) : (
        <div className="flex h-[110px] items-center gap-3 rounded-[14px] border border-line p-3">
          <span className="flex size-[84px] items-center justify-center rounded-[10px] bg-row text-muted">
            <Icon name="image" size={22} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="truncate text-[13px] font-semibold">{file}</span>
            <span className="text-xs text-ok-ink">Uploaded</span>
          </span>
          <button type="button" className="btn btn-g size-[34px] !rounded-[10px] !p-0" aria-label={`Remove ${label.toLowerCase()}`} onClick={() => onPick("")}>
            <Icon name="trash" size={15} />
          </button>
        </div>
      )}
      {(tooBig || error) && <span className="text-xs font-medium text-danger-ink">{tooBig || error}</span>}
    </div>
  );
}
