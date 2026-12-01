// Domain types for the RescueTap organization dashboard.

export type Priority = "Critical" | "High" | "Medium" | "Low";
export type IncidentStatus = "new" | "ack" | "resolved";
export type TimelineTone = "red" | "amber" | "green" | "gray";
export type TimelineEntry = [time: string, label: string, tone: TimelineTone];

export interface Incident {
  id: string;
  type: "alert" | "report";
  cat?: string;
  other?: string;
  prio?: Priority;
  status: IncidentStatus;
  name: string;
  phone: string;
  place: string;
  state: string;
  address: string;
  lon: number;
  lat: number;
  acc: string;
  ago: string;
  date: string;
  time: string;
  mins?: number;
  voice: string | null;
  photos?: number;
  device: string;
  desc?: string;
  outcome?: string;
  tl: TimelineEntry[];
}

export type PassStatus = "expected" | "in" | "overdue" | "out" | "cancelled";
export type PassWhen = "today" | "upcoming" | "past";
export type NotifyChannel = "Email" | "SMS";
export type LogEntry = [time: string, label: string];

export interface VisitorPass {
  code: string;
  name: string;
  phone: string;
  email: string;
  purpose: string;
  plate: string;
  when: PassWhen;
  date: string;
  start: string;
  end: string;
  status: PassStatus;
  recurring: boolean;
  notify: NotifyChannel;
  inAt?: string;
  outAt?: string;
  late?: boolean;
  log: LogEntry[];
}

export type DriverType = "Residential" | "Staff" | "Commercial";
export type DriverStatus = "active" | "blacklisted";

export interface Driver {
  id: number;
  first: string;
  last: string;
  email: string;
  phone: string;
  address: string;
  type: DriverType;
  vehicle: string;
  year: string;
  plate: string;
  reg: string;
  status: DriverStatus;
  added: string;
  reason?: string;
  blockedOn?: string;
  p1: string;
  p2: string;
}

export interface GateLogEntry {
  t: string;
  label: string;
  c: string;
}

export type ToastTone = "ok" | "warn" | "danger" | "neutral";
