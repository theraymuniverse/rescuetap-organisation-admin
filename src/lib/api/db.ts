"use client";

import { useSyncExternalStore } from "react";
import type { Driver, GateLogEntry, Incident, VisitorPass } from "../types";
import { INCIDENTS } from "../mock/incidents";
import { NEXT_PASS_NUMBER, PASSES } from "../mock/passes";
import { DRIVERS, GATE_LOG } from "../mock/drivers";
import { MEMBERS, type Member } from "../mock/members";

export interface OrgProfile {
  name: string;
  email: string;
  phone: string;
  kind: string;
  address: string;
  logo: boolean;
}

/** [push, email, sms] per event. */
export type NotifyPrefs = Record<"sos" | "report" | "critical" | "unack" | "visitor" | "weekly", [boolean, boolean, boolean]>;

export interface SeatRequest {
  id: string;
  line: string;
}

export interface Session {
  id: number;
  device: string;
  where: string;
  current?: boolean;
}

export interface DbState {
  incidents: Incident[];
  passes: VisitorPass[];
  nextPass: number;
  drivers: Driver[];
  nextDriver: number;
  gateLog: GateLogEntry[];
  members: Member[];
  org: OrgProfile;
  notify: NotifyPrefs;
  pendingRequest: SeatRequest | null;
  nextRequest: number;
  sessions: Session[];
  twoFactor: boolean;
  /** Per-viewer preference, persisted to localStorage. */
  hidePii: boolean;
}

export const INITIAL_ORG: OrgProfile = {
  name: "Tester Number 1",
  email: "testing@rescuetap.com",
  phone: "+234 803 000 1122",
  kind: "Corporate office",
  address: "Plot 3, Olugbesoye Olujimi Street, Mabushi, Abuja",
  logo: false,
};

export const INITIAL_NOTIFY: NotifyPrefs = {
  sos: [true, true, true],
  report: [true, true, false],
  critical: [true, true, true],
  unack: [true, false, true],
  visitor: [true, false, false],
  weekly: [false, true, false],
};

function seed(): DbState {
  return {
    incidents: INCIDENTS,
    passes: PASSES,
    nextPass: NEXT_PASS_NUMBER,
    drivers: DRIVERS,
    nextDriver: 5,
    gateLog: GATE_LOG,
    members: MEMBERS,
    org: INITIAL_ORG,
    notify: INITIAL_NOTIFY,
    pendingRequest: null,
    nextRequest: 15,
    sessions: [
      { id: 1, device: "Chrome on macOS", where: "Abuja, Nigeria · active now", current: true },
      { id: 2, device: "Safari on iPhone", where: "Keffi, Nigeria · 2 days ago" },
      { id: 3, device: "Chrome on Windows", where: "Lagos, Nigeria · Nov 1" },
    ],
    twoFactor: false,
    hidePii: false,
  };
}

/* ---------------------------------------------------------------------------
 * Tiny observable store. The mock API (./index.ts) is the only writer; pages
 * read through `useDb(selector)`. Selectors must return stable references
 * (a slice of state, or a primitive) to avoid re-render loops.
 * ------------------------------------------------------------------------- */

let state: DbState = seed();
let piiLoaded = false;
const listeners = new Set<() => void>();

export function getDb(): DbState {
  return state;
}

export function setDb(updater: (s: DbState) => Partial<DbState>): void {
  state = { ...state, ...updater(state) };
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  if (!piiLoaded && typeof window !== "undefined") {
    piiLoaded = true;
    try {
      if (window.localStorage.getItem("rt-hide-pii") === "1") {
        queueMicrotask(() => setDb(() => ({ hidePii: true })));
      }
    } catch {
      /* storage unavailable */
    }
  }
  listeners.add(l);
  return () => listeners.delete(l);
}

const serverSnapshot = seed();

export function useDb<T>(selector: (s: DbState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(serverSnapshot),
  );
}

export function setHidePii(on: boolean) {
  try {
    window.localStorage.setItem("rt-hide-pii", on ? "1" : "0");
  } catch {
    /* storage unavailable */
  }
  setDb(() => ({ hidePii: on }));
}

/* Derived selectors (primitives only). */
export const selectActiveAlerts = (s: DbState) => s.incidents.filter((i) => i.status !== "resolved").length;
export const selectUnacked = (s: DbState) => s.incidents.filter((i) => i.status === "new").length;
export const selectSeatsUsed = (s: DbState) => s.members.filter((m) => m.status !== "deactivated").length;
export const selectDriverCount = (s: DbState) => s.drivers.length;
export const selectOnSite = (s: DbState) =>
  s.passes.filter((p) => p.when === "today" && (p.status === "in" || p.status === "overdue")).length;
