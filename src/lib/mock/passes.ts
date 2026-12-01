import type { VisitorPass } from "../types";

function P(
  code: string,
  name: string,
  phone: string,
  purpose: string,
  plate: string,
  when: VisitorPass["when"],
  date: string,
  start: string,
  end: string,
  status: VisitorPass["status"],
  extra: Partial<VisitorPass> = {},
): VisitorPass {
  return {
    code,
    name,
    phone,
    email: name.toLowerCase().replace(/[^a-z]+/g, ".").replace(/^\.|\.$/g, "") + "@example.com",
    purpose,
    plate,
    when,
    date,
    start,
    end,
    status,
    recurring: false,
    notify: "Email",
    log: [
      ["Nov 9, 14:12", "Pass created by Tester Number 1 admin"],
      ["Nov 9, 14:12", "Pass sent by email"],
    ],
    ...extra,
  };
}

export const PASSES: VisitorPass[] = [
  P("BH-0007", "Ada Nwankwo", "+234 803 555 0142", "Meeting with Mr Oyewole Joledo", "ABJ 482 KF", "today", "Today", "16:30", "17:30", "expected"),
  P("BH-0006", "Rev. Fr. Celestine Eze", "+234 802 334 1190", "Meeting at the Innovation Hub", "No vehicle", "today", "Today", "15:00", "16:00", "overdue", { inAt: "15:04", log: [["Nov 8, 10:20", "Pass created by Tester Number 1 admin"], ["Today, 15:04", "Checked in at the main gate"]] }),
  P("BH-0003", "Ikechukwu Ajogu", "+234 817 045 4742", "Contractor · CCTV installation", "KRU 219 BN", "today", "Today", "08:00", "18:00", "in", { inAt: "08:07", recurring: true, log: [["Nov 1, 09:00", "Recurring pass created"], ["Today, 08:07", "Checked in at the main gate"]] }),
  P("BH-0008", "Akintunde Ojo", "+234 703 900 4690", "Guest of Hauwa Musa · Flat 4B", "No vehicle", "today", "Today", "12:35", "20:00", "in", { inAt: "12:40" }),
  P("BH-0009", "Isaac Okwuzi", "+234 702 560 1208", "Interview with HR", "No vehicle", "today", "Today", "17:15", "18:00", "expected"),
  P("BH-0005", "Christiana Paul", "+234 907 552 1049", "Delivery · parcel for Block A", "LFA 330 TT", "today", "Today", "10:29", "10:45", "out", { inAt: "10:31", outAt: "10:44" }),
  P("BH-0004", "Mark Oguche", "+234 813 479 5983", "Plumbing repairs · Block C", "GWA 771 XA", "today", "Today", "10:21", "13:00", "out", { inAt: "10:25", outAt: "12:51" }),
  P("BH-0010", "Babajide Adeyemo", "+234 810 123 4567", "Meeting at Social Good Fund Africa", "No vehicle", "upcoming", "Tomorrow", "15:00", "16:00", "expected"),
  P("BH-0011", "Oloruntoba Adefila", "+234 806 223 4011", "Board meeting", "ABJ 110 QE", "upcoming", "Nov 12", "16:00", "17:00", "expected"),
  P("BH-0002", "Abdulkadir Saidu", "+234 805 887 2210", "Generator servicing", "No vehicle", "past", "Nov 5", "12:14", "14:00", "out", { inAt: "12:20", outAt: "13:58" }),
  P("BH-0001", "Ephraim Umunnakwe", "+234 808 366 4431", "Site inspection", "No vehicle", "past", "Nov 4", "16:00", "17:00", "out", { inAt: "16:12", outAt: "17:35", late: true }),
  P("BH-0000", "Grace Ekanem", "+234 909 410 7783", "Courier pickup", "No vehicle", "past", "Nov 3", "11:00", "11:30", "cancelled"),
];

export const NEXT_PASS_NUMBER = 12;

export function passCode(n: number): string {
  return "BH-" + String(n).padStart(4, "0");
}
