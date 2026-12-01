import type { Incident } from "../types";

export const ADMIN_NAME = "Tester Number 1";

export const INCIDENTS: Incident[] = [
  { id: "RT-2611-0142", type: "alert", status: "new", name: "Hauwa Musa", phone: "+234 803 412 5512", place: "Keffi", state: "Nasarawa", address: "Near Keffi Main Market, Jos Road", lon: 7.873, lat: 8.848, acc: "±12 m", ago: "14 min ago", date: "Today", time: "16:34", mins: 14, voice: "0:23", device: "Android · battery 31% · location sharing on",
    tl: [["16:34", "SOS raised from the RescueTap app", "red"], ["16:34", "Live location shared (±12 m)", "gray"], ["16:35", "Voice note recorded (0:23)", "gray"], ["16:35", "Org admins notified by push and SMS", "gray"]] },
  { id: "RT-2611-0141", type: "report", cat: "Fire", prio: "Critical", status: "ack", name: "Chidi Nwosu", phone: "+234 806 230 7781", place: "Mararaba, Karu", state: "Nasarawa", address: "Mararaba Junction, opposite the filling station", lon: 7.592, lat: 9.012, acc: "±25 m", ago: "6 min ago", date: "Today", time: "16:42", mins: 6, voice: null, photos: 2, device: "iPhone · battery 64%",
    desc: "Smoke coming from a shop roof and the fire is spreading to the next shop. People are clearing the area.",
    tl: [["16:42", "Fire report submitted · Critical priority", "red"], ["16:42", "2 photos attached", "gray"], ["16:44", "Acknowledged by Tester Number 1 admin", "amber"], ["16:45", "Note: Fire service called, ETA 10 min", "gray"]] },
  { id: "RT-2611-0140", type: "report", cat: "Theft/Crime", prio: "High", status: "resolved", name: "Amaka Obi", phone: "+234 802 118 9034", place: "Wuse 2, AMAC", state: "FCT", address: "Aminu Kano Crescent, Wuse 2", lon: 7.472, lat: 9.081, acc: "±18 m", ago: "Today, 13:05", date: "Today", time: "13:05", voice: null, device: "Android · battery 72%", outcome: "Referred to police",
    desc: "Phone snatched by two men on a motorcycle heading towards Banex.",
    tl: [["13:05", "Theft/Crime report submitted · High priority", "red"], ["13:07", "Acknowledged by Tester Number 1 admin", "amber"], ["13:40", "Resolved · Referred to police (Wuse division)", "green"]] },
  { id: "RT-2611-0139", type: "alert", status: "resolved", name: "Tunde Bakare", phone: "+234 809 774 2210", place: "Gwagwalada", state: "FCT", address: "University of Abuja main gate road", lon: 7.083, lat: 8.942, acc: "±9 m", ago: "Today, 09:12", date: "Today", time: "09:12", voice: "0:41", device: "Android · battery 88%", outcome: "False alarm",
    tl: [["09:12", "SOS raised from the RescueTap app", "red"], ["09:13", "Voice note recorded (0:41)", "gray"], ["09:14", "Acknowledged by Tester Number 1 admin", "amber"], ["09:16", "Resolved · False alarm, pressed by accident (confirmed by phone)", "green"]] },
  { id: "RT-2611-0138", type: "report", cat: "Road/FRSC", prio: "Medium", status: "resolved", name: "Zainab Lawal", phone: "+234 805 661 0045", place: "Keffi", state: "Nasarawa", address: "Abuja–Keffi Expressway, km 32", lon: 7.842, lat: 8.871, acc: "±30 m", ago: "Yesterday, 18:20", date: "Yesterday", time: "18:20", voice: null, device: "iPhone · battery 40%", outcome: "Referred to FRSC",
    desc: "A broken-down truck is blocking one lane and traffic is building up.",
    tl: [["18:20", "Road/FRSC report submitted · Medium priority", "red"], ["18:26", "Acknowledged by Tester Number 1 admin", "amber"], ["19:05", "Resolved · Referred to FRSC, truck towed", "green"]] },
  { id: "RT-2611-0137", type: "report", cat: "Medical/Health", prio: "High", status: "resolved", name: "Emeka Eze", phone: "+234 816 092 3378", place: "Bwari", state: "FCT", address: "Bwari Area Council secretariat", lon: 7.381, lat: 9.279, acc: "±15 m", ago: "Yesterday, 11:02", date: "Yesterday", time: "11:02", voice: "0:18", device: "Android · battery 55%", outcome: "Medical help given",
    desc: "A colleague collapsed at the office. She is conscious but very weak.",
    tl: [["11:02", "Medical/Health report submitted · High priority", "red"], ["11:03", "Acknowledged by Tester Number 1 admin", "amber"], ["11:30", "Resolved · Medical help given, taken to the general hospital", "green"]] },
  { id: "RT-2611-0136", type: "alert", status: "resolved", name: "Fatima Bello", phone: "+234 813 507 6623", place: "Lafia", state: "Nasarawa", address: "Shendam Road, Lafia", lon: 8.522, lat: 8.493, acc: "±11 m", ago: "Nov 8, 22:47", date: "Nov 8", time: "22:47", voice: "0:35", device: "Android · battery 19%", outcome: "Help arrived",
    tl: [["22:47", "SOS raised from the RescueTap app", "red"], ["22:48", "Voice note recorded (0:35)", "gray"], ["22:51", "Acknowledged by Tester Number 1 admin", "amber"], ["23:20", "Resolved · Help arrived, escorted home", "green"]] },
  { id: "RT-2611-0135", type: "report", cat: "Accident", prio: "Critical", status: "resolved", name: "Ngozi Okafor", phone: "+234 807 330 1189", place: "Kuje", state: "FCT", address: "Kuje–Gwagwalada road, near the cattle market", lon: 7.226, lat: 8.874, acc: "±20 m", ago: "Nov 8, 08:15", date: "Nov 8", time: "08:15", voice: null, photos: 1, device: "iPhone · battery 77%", outcome: "Help arrived",
    desc: "Two cars collided at the junction. One driver is trapped and bleeding.",
    tl: [["08:15", "Accident report submitted · Critical priority", "red"], ["08:16", "Acknowledged by Tester Number 1 admin", "amber"], ["08:52", "Resolved · Help arrived, ambulance took the injured driver", "green"]] },
  { id: "RT-2611-0134", type: "report", cat: "Danger Zone", prio: "Medium", status: "resolved", name: "Kemi Alade", phone: "+234 818 245 9902", place: "Garki, AMAC", state: "FCT", address: "Ladoke Akintola Boulevard, Garki II", lon: 7.494, lat: 9.031, acc: "±14 m", ago: "Nov 7, 15:30", date: "Nov 7", time: "15:30", voice: null, device: "Android · battery 60%", outcome: "Referred to council",
    desc: "Open manhole on the walkway with no warning sign.",
    tl: [["15:30", "Danger Zone report submitted · Medium priority", "red"], ["15:41", "Acknowledged by Tester Number 1 admin", "amber"], ["Nov 8", "Resolved · Referred to AMAC works department", "green"]] },
  { id: "RT-2611-0133", type: "report", cat: "Flood", prio: "High", status: "resolved", name: "Yusuf Danladi", phone: "+234 803 998 4410", place: "Nasarawa", state: "Nasarawa", address: "Riverside settlement, Nasarawa town", lon: 7.712, lat: 8.538, acc: "±35 m", ago: "Nov 6, 07:58", date: "Nov 6", time: "07:58", voice: "0:29", device: "Android · battery 45%", outcome: "Help arrived",
    desc: "Water has entered several homes after the overnight rain. Families need help moving out.",
    tl: [["07:58", "Flood report submitted · High priority", "red"], ["08:05", "Acknowledged by Tester Number 1 admin", "amber"], ["10:40", "Resolved · Help arrived, families moved to the primary school", "green"]] },
  { id: "RT-2611-0132", type: "alert", status: "resolved", name: "Daniel Akpan", phone: "+234 810 441 7720", place: "Suleja", state: "Niger", address: "Suleja Central Market, east gate", lon: 7.181, lat: 9.181, acc: "±10 m", ago: "Nov 6, 19:22", date: "Nov 6", time: "19:22", voice: null, device: "iPhone · battery 52%", outcome: "Help arrived",
    tl: [["19:22", "SOS raised from the RescueTap app", "red"], ["19:24", "Acknowledged by Tester Number 1 admin", "amber"], ["19:50", "Resolved · Help arrived, threat cleared by market security", "green"]] },
  { id: "RT-2611-0131", type: "report", cat: "Other", other: "Gas leak", prio: "Low", status: "resolved", name: "Blessing Udo", phone: "+234 815 760 3381", place: "Akwanga", state: "Nasarawa", address: "Staff quarters, Akwanga", lon: 8.401, lat: 8.911, acc: "±16 m", ago: "Nov 5, 12:10", date: "Nov 5", time: "12:10", voice: null, device: "Android · battery 83%", outcome: "Resolved on site",
    desc: "Smell of gas near the generator house. Area cordoned off and no one hurt.",
    tl: [["12:10", "Other (Gas leak) report submitted · Low priority", "red"], ["12:25", "Acknowledged by Tester Number 1 admin", "amber"], ["13:00", "Resolved on site · Leak fixed by maintenance", "green"]] },
];

export const OUTCOMES = ["Help arrived", "Referred to police", "Referred to fire service", "Medical help given", "False alarm"];

/** Named places used to label the incident detail map. [name, lon, lat] */
export const MAP_PLACES: [string, number, number][] = [
  ["AMAC", 7.49, 9.05], ["Wuse 2", 7.47, 9.08], ["Garki", 7.49, 9.03], ["Bwari", 7.38, 9.28], ["Gwagwalada", 7.08, 8.94], ["Kuje", 7.23, 8.86], ["Kwali", 7.02, 8.79], ["Karu", 7.63, 8.99], ["Mararaba", 7.59, 9.01], ["Keffi", 7.87, 8.85], ["Kokona", 7.98, 8.79], ["Lafia", 8.52, 8.49], ["Akwanga", 8.40, 8.91], ["Nasarawa", 7.71, 8.54], ["Suleja", 7.18, 9.18], ["Masaka", 7.66, 9.00],
];
