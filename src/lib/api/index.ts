"use client";

/**
 * Mock API. Every call is async with simulated latency and writes to the
 * in-memory store in ./db.ts. To connect a real backend, replace the bodies
 * of these functions with fetch calls and update the store from the response.
 */

import { getDb, setDb, type NotifyPrefs, type OrgProfile } from "./db";
import type { Driver, IncidentStatus, NotifyChannel, PassStatus, VisitorPass } from "../types";
import { passCode } from "../mock/passes";
import { driverCode } from "../mock/drivers";
import { CSV_READY, type Member, type MemberRole } from "../mock/members";
import { DEMO_TODAY_ISO, DEMO_TODAY_LABEL, dayLabel, demoNow } from "../clock";
import { formatNgPhone } from "../format";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* ----------------------------- Incidents ----------------------------- */

function patchIncident(id: string, status: IncidentStatus, line: [string, string, "amber" | "green"], outcome?: string) {
  setDb((s) => ({
    incidents: s.incidents.map((i) =>
      i.id === id ? { ...i, status, outcome: outcome ?? i.outcome, tl: [...i.tl, ["Now", line[1], line[2]]] } : i,
    ),
  }));
}

export const incidents = {
  async acknowledge(id: string) {
    await delay(250);
    patchIncident(id, "ack", ["Now", "Acknowledged by you · the reporter has been told help is on the way", "amber"]);
  },
  async resolve(id: string, outcome: string) {
    await delay(300);
    patchIncident(id, "resolved", ["Now", `Resolved by you · ${outcome}`, "green"], outcome);
  },
  async reopen(id: string) {
    await delay(250);
    patchIncident(id, "ack", ["Now", "Reopened by you", "amber"]);
  },
};

/* ------------------------------ Passes ------------------------------- */

function updatePass(code: string, patch: Partial<VisitorPass>, logLine?: [string, string]) {
  setDb((s) => ({
    passes: s.passes.map((p) => (p.code === code ? { ...p, ...patch, log: logLine ? [...p.log, logLine] : p.log } : p)),
  }));
}

export interface NewPassInput {
  name: string;
  phone: string;
  email: string;
  purpose: string;
  plate: string;
  date: string;
  start: string;
  end: string;
  notify: NotifyChannel;
  recurring: boolean;
}

export const passes = {
  nextCode: () => passCode(getDb().nextPass),
  async create(f: NewPassInput): Promise<VisitorPass> {
    await delay(1000);
    const code = passCode(getDb().nextPass);
    const t = demoNow();
    const pass: VisitorPass = {
      code,
      name: f.name.trim(),
      phone: formatNgPhone(f.phone),
      email: f.email.trim() || "No email",
      purpose: f.purpose.trim() || "No purpose given",
      plate: f.plate.trim() ? f.plate.trim().toUpperCase() : "No vehicle",
      when: f.date === DEMO_TODAY_ISO ? "today" : "upcoming",
      date: dayLabel(f.date),
      start: f.start,
      end: f.end,
      status: "expected",
      recurring: f.recurring,
      notify: f.notify,
      log: [
        [`Today, ${t}`, "Pass created by you"],
        [`Today, ${t}`, `Pass sent by ${f.notify === "SMS" ? "SMS" : "email"}`],
      ],
    };
    setDb((s) => ({ passes: [pass, ...s.passes], nextPass: s.nextPass + 1 }));
    return pass;
  },
  async checkIn(code: string, where = "from the dashboard") {
    await delay(200);
    const t = demoNow();
    updatePass(code, { status: "in", inAt: t }, [`Today, ${t}`, `Checked in ${where}`]);
    return t;
  },
  async checkOut(code: string, where = "from the dashboard") {
    await delay(200);
    const t = demoNow();
    const p = getDb().passes.find((x) => x.code === code);
    updatePass(code, { status: "out", outAt: t, late: p?.status === "overdue" }, [`Today, ${t}`, `Checked out ${where}`]);
    return t;
  },
  async cancel(code: string) {
    await delay(300);
    updatePass(code, { status: "cancelled" as PassStatus }, [`Today, ${demoNow()}`, "Pass cancelled by you"]);
  },
};

/* ------------------------------ Drivers ------------------------------ */

export type DriverInput = Omit<Driver, "id" | "status" | "added" | "reason" | "blockedOn">;

export const normPlate = (p: string) => p.toUpperCase().replace(/[^A-Z0-9]/g, "");
const prettyPlate = (p: string) => normPlate(p).replace(/^([A-Z]{3})(\d+)([A-Z]{2})$/, "$1 $2 $3");

export const drivers = {
  async create(f: DriverInput): Promise<Driver> {
    await delay(1000);
    const id = getDb().nextDriver;
    const d: Driver = { ...f, id, plate: prettyPlate(f.plate), status: "active", added: DEMO_TODAY_LABEL };
    setDb((s) => ({ drivers: [...s.drivers, d], nextDriver: s.nextDriver + 1 }));
    return d;
  },
  async update(id: number, f: DriverInput) {
    await delay(1000);
    setDb((s) => ({ drivers: s.drivers.map((x) => (x.id === id ? { ...x, ...f, plate: prettyPlate(f.plate) } : x)) }));
  },
  async blacklist(id: number, reason: string) {
    await delay(300);
    setDb((s) => ({
      drivers: s.drivers.map((x) => (x.id === id ? { ...x, status: "blacklisted", reason, blockedOn: DEMO_TODAY_LABEL } : x)),
    }));
  },
  async restore(id: number) {
    await delay(300);
    setDb((s) => ({ drivers: s.drivers.map((x) => (x.id === id ? { ...x, status: "active", reason: "", blockedOn: "" } : x)) }));
  },
  code: driverCode,
};

/* ------------------------------- Gate -------------------------------- */

export type GateResult =
  | { kind: "notfound"; code: string }
  | { kind: "pass"; code: string; pass: VisitorPass }
  | { kind: "driver"; code: string; driver: Driver };

export const gate = {
  async verify(raw: string): Promise<GateResult> {
    await delay(700);
    const code = raw.trim().toUpperCase();
    const db = getDb();
    const pass = db.passes.find((p) => p.code === code);
    if (pass) return { kind: "pass", code, pass };
    const driver = db.drivers.find((d) => driverCode(d.id) === code);
    if (driver) return { kind: "driver", code, driver };
    return { kind: "notfound", code };
  },
  log(label: string, c: string) {
    const t = demoNow();
    setDb((s) => ({ gateLog: [{ t, label, c }, ...s.gateLog].slice(0, 8) }));
    return t;
  },
};

/* ------------------------------ Members ------------------------------ */

export interface InviteInput {
  first: string;
  last: string;
  email: string;
  phone: string;
  role: MemberRole;
}

function toMember(id: number, first: string, last: string, email: string, phone: string, role: MemberRole): Member {
  return { id, first, last, email, phone, role, status: "invited", joined: "Invited today", seen: "—", alerts: 0, reports: 0 };
}

export const members = {
  async invite(f: InviteInput): Promise<Member> {
    await delay(1000);
    const d = f.phone.replace(/\D/g, "").replace(/^0/, "");
    const id = 100 + getDb().members.length;
    const m = toMember(id, f.first.trim(), f.last.trim(), f.email.trim().toLowerCase(), `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`, f.role);
    setDb((s) => ({ members: [...s.members, m] }));
    return m;
  },
  async parseCsv() {
    await delay(1300);
    return { file: "members-november.csv", rows: 12, ready: CSV_READY.length, skipped: 2 };
  },
  async importReady(n: number): Promise<Member[]> {
    await delay(1300);
    const base = 200 + getDb().members.length;
    const add = CSV_READY.slice(0, n).map(([first, last], i) =>
      toMember(base + i, first, last, `${first}.${last}`.toLowerCase() + "@example.com", `80${i + 1} 000 ${1000 + i}`, "Member"),
    );
    setDb((s) => ({ members: [...s.members, ...add] }));
    return add;
  },
  async resend(id: number) {
    await delay(300);
    return getDb().members.find((m) => m.id === id);
  },
  async setRole(id: number, role: MemberRole) {
    await delay(200);
    setDb((s) => ({ members: s.members.map((m) => (m.id === id ? { ...m, role } : m)) }));
  },
  async deactivate(id: number) {
    await delay(300);
    setDb((s) => ({ members: s.members.map((m) => (m.id === id ? { ...m, status: "deactivated" } : m)) }));
  },
  async withdraw(id: number) {
    await delay(300);
    setDb((s) => ({ members: s.members.filter((m) => m.id !== id) }));
  },
  async reactivate(id: number) {
    await delay(300);
    setDb((s) => ({ members: s.members.map((m) => (m.id === id ? { ...m, status: "active" } : m)) }));
  },
};

/* ------------------------------ Settings ----------------------------- */

export const settings = {
  async saveOrg(org: OrgProfile) {
    await delay(900);
    setDb(() => ({ org }));
  },
  async saveNotify(notify: NotifyPrefs) {
    await delay(900);
    setDb(() => ({ notify }));
  },
  async requestSeats(users: number, drivers: number, urgency: string) {
    await delay(1000);
    const id = `SR-${String(getDb().nextRequest).padStart(4, "0")}`;
    const parts: string[] = [];
    if (users) parts.push(`+${users} member seat${users === 1 ? "" : "s"}`);
    if (drivers) parts.push(`+${drivers} driver slot${drivers === 1 ? "" : "s"}`);
    setDb((s) => ({
      pendingRequest: { id, line: `${parts.join(", ")} · ${urgency} urgency · sent today` },
      nextRequest: s.nextRequest + 1,
    }));
    return id;
  },
  async withdrawRequest() {
    await delay(300);
    const id = getDb().pendingRequest?.id;
    setDb(() => ({ pendingRequest: null }));
    return id;
  },
  async changePassword() {
    await delay(1000);
  },
  async setTwoFactor(on: boolean) {
    await delay(150);
    setDb(() => ({ twoFactor: on }));
  },
  async signOutSession(id: number) {
    await delay(200);
    setDb((s) => ({ sessions: s.sessions.filter((x) => x.id !== id) }));
  },
  async signOutOthers() {
    await delay(300);
    setDb((s) => ({ sessions: s.sessions.filter((x) => x.current) }));
  },
};

/* -------------------------------- Auth ------------------------------- */

export const auth = {
  async signIn(email: string, password: string) {
    await delay(900);
    if (!email || password.length < 8) throw new Error("invalid");
    document.cookie = `rt_session=1; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
  },
  signOut() {
    document.cookie = "rt_session=; path=/; max-age=0; samesite=lax";
  },
  async sendReset() {
    await delay(1000);
  },
};
