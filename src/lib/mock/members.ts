export type MemberRole = "Member" | "Admin";
export type MemberStatus = "active" | "invited" | "deactivated";

export interface Member {
  id: number;
  first: string;
  last: string;
  email: string;
  phone: string;
  role: MemberRole;
  status: MemberStatus;
  joined: string;
  seen: string;
  alerts: number;
  reports: number;
}

export const MEMBER_SEATS = 30;

const ROWS: [string, string, string, MemberRole, MemberStatus, string, string][] = [
  ["Amaka", "Obi", "802 118 9034", "Admin", "active", "Nov 5, 2025", "Today"], ["Hauwa", "Musa", "803 412 5512", "Member", "active", "Nov 5, 2025", "14 min ago"],
  ["Chidi", "Nwosu", "806 230 7781", "Member", "active", "Dec 5, 2025", "6 min ago"], ["Tunde", "Bakare", "809 774 2210", "Member", "active", "Dec 19, 2025", "Today"],
  ["Zainab", "Lawal", "805 661 0045", "Member", "active", "Dec 20, 2025", "Yesterday"], ["Emeka", "Eze", "816 092 3378", "Member", "active", "Dec 20, 2025", "Yesterday"],
  ["Fatima", "Bello", "813 507 6623", "Member", "active", "Jan 8, 2026", "Nov 8"], ["Ngozi", "Okafor", "807 330 1189", "Admin", "active", "Jan 8, 2026", "Nov 8"],
  ["Kemi", "Alade", "818 245 9902", "Member", "active", "Jan 29, 2026", "Nov 7"], ["Yusuf", "Danladi", "803 998 4410", "Member", "active", "Feb 2, 2026", "Nov 6"],
  ["Daniel", "Akpan", "810 441 7720", "Member", "active", "Feb 14, 2026", "Nov 6"], ["Blessing", "Udo", "815 760 3381", "Member", "active", "Mar 3, 2026", "Nov 5"],
  ["Segun", "Adeyemi", "802 990 1123", "Member", "active", "Mar 3, 2026", "Nov 2"], ["Ibrahim", "Sani", "806 551 8890", "Member", "active", "Apr 11, 2026", "Oct 30"],
  ["Aisha", "Garba", "811 230 5567", "Member", "active", "May 6, 2026", "Oct 28"], ["Musa", "Ibrahim", "813 664 0021", "Member", "active", "May 6, 2026", "Oct 21"],
  ["Chiamaka", "Eze", "814 778 3302", "Member", "active", "Jun 18, 2026", "Oct 17"], ["Olumide", "Ajayi", "809 221 4456", "Member", "active", "Jul 2, 2026", "Oct 3"],
  ["Grace", "Okoro", "803 115 6678", "Member", "active", "Aug 20, 2026", "Sep 29"], ["Efosa", "Omoregie", "817 440 9012", "Member", "active", "Sep 9, 2026", "Sep 12"],
  ["Funmi", "Adebayo", "805 332 1100", "Member", "invited", "Invited Nov 8", "—"], ["Kelechi", "Obi", "806 909 2234", "Member", "invited", "Invited Nov 8", "—"],
  ["Sani", "Abdullahi", "812 005 7788", "Member", "invited", "Invited Nov 9", "—"], ["Victor", "Udoh", "808 676 4411", "Member", "deactivated", "Feb 2, 2026", "Aug 14"],
];

export const MEMBERS: Member[] = ROWS.map((r, i) => ({
  id: i + 1,
  first: r[0],
  last: r[1],
  email: `${r[0]}.${r[1]}`.toLowerCase() + "@example.com",
  phone: r[2],
  role: r[3],
  status: r[4],
  joined: r[5],
  seen: r[6],
  alerts: (i * 7) % 5,
  reports: (i * 3) % 4,
}));

/** What the demo CSV import "finds" in members-november.csv. */
export const CSV_READY: [string, string][] = [
  ["Adaeze", "Nnamdi"], ["Bello", "Yakubu"], ["Chinedu", "Ibe"], ["Dupe", "Ojo"], ["Emmanuel", "Etim"],
  ["Folake", "Ade"], ["Gift", "Okon"], ["Hassan", "Bala"], ["Ifeoma", "Uche"], ["Jide", "Coker"],
];
