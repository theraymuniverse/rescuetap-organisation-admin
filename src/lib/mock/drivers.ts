import type { Driver, GateLogEntry } from "../types";

export const DRIVER_SLOTS = 5;

export const DRIVERS: Driver[] = [
  { id: 1, first: "Israel", last: "Idowu", email: "israel.idowu@example.com", phone: "803 221 6677", address: "14 Ahmadu Bello Way, Garki, Abuja", type: "Residential", vehicle: "Toyota Corolla", year: "2020", plate: "ABJ 482 KF", reg: "REG-001", status: "active", added: "Feb 20, 2026", p1: "israel-idowu.jpg", p2: "corolla-front.jpg" },
  { id: 2, first: "Halima", last: "Sule", email: "halima.sule@example.com", phone: "806 410 2235", address: "Plot 22, Mararaba, Karu", type: "Staff", vehicle: "Honda Accord", year: "2018", plate: "KRU 219 BN", reg: "REG-002", status: "active", added: "Apr 3, 2026", p1: "halima.jpg", p2: "accord.jpg" },
  { id: 3, first: "Peter", last: "Okon", email: "peter.okon@example.com", phone: "809 552 0091", address: "Kugbo Estate, Abuja", type: "Commercial", vehicle: "Toyota Hiace (shuttle)", year: "2019", plate: "GWA 771 XA", reg: "REG-003", status: "active", added: "Jul 14, 2026", p1: "peter.jpg", p2: "hiace.jpg" },
  { id: 4, first: "Musa", last: "Garba", email: "musa.garba@example.com", phone: "813 090 4410", address: "Old Market Road, Lafia", type: "Commercial", vehicle: "Nissan Urvan", year: "2016", plate: "LFA 330 TT", reg: "REG-004", status: "blacklisted", added: "Sep 2, 2026", reason: "Repeated entry without a pass.", blockedOn: "Sep 18, 2026", p1: "musa.jpg", p2: "urvan.jpg" },
];

export function driverCode(id: number): string {
  return "RT-DRV-" + String(id).padStart(4, "0");
}

export const GATE_LOG: GateLogEntry[] = [
  { t: "16:41", label: "Akintunde Ojo checked out · BH-0008", c: "#98A2B3" },
  { t: "16:12", label: "Denied entry · unknown code BH-7731", c: "#F04438" },
  { t: "15:04", label: "Rev. Fr. Celestine Eze checked in · BH-0006", c: "#12B76A" },
];
