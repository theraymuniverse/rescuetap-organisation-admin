/**
 * Incident analytics for the Overview page.
 *
 * `records()` generates a deterministic sample history (Dec 2024 – Nov 10 2026)
 * of SOS alerts and reports. `computeOverview()` aggregates it for the
 * selected period and filters. With a real backend, replace `records()` with
 * fetched rows of the same `IncidentRecord` shape.
 */

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTHS_FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAYS_FULL = ["Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays", "Sundays"];

export const RED = "#DE2A32";
export const URG = [
  { name: "Critical", c: "#8A1218" },
  { name: "High", c: "#F97316" },
  { name: "Medium", c: "#F5A30B" },
  { name: "Low", c: "#12B76A" },
] as const;

const CATS = [
  { name: "Theft/Crime", w: 22, u: [10, 35, 40, 15] },
  { name: "Road/FRSC", w: 16, u: [5, 20, 40, 35] },
  { name: "Medical/Health", w: 14, u: [20, 40, 30, 10] },
  { name: "Accident", w: 13, u: [25, 45, 25, 5] },
  { name: "Danger Zone", w: 10, u: [10, 35, 40, 15] },
  { name: "Fire", w: 6, u: [50, 40, 10, 0] },
  { name: "Flood", w: 5, u: [25, 45, 25, 5] },
  { name: "Other", w: 5, u: [5, 20, 40, 35] },
];
const OTHER: [string, number][] = [["Gas leak", 4], ["Power line down", 4], ["Noise disturbance", 3], ["Missing person", 3], ["Wildlife attack", 2], ["Structural collapse", 2]];
const STATE_NAMES: Record<string, string> = { FC: "FCT", NA: "Nasarawa", NI: "Niger", KD: "Kaduna", PL: "Plateau", KO: "Kogi", LA: "Lagos", BE: "Benue" };
type Lga = [name: string, weight: number, lon: number, lat: number, spread: number];
const AREAS: { st: string; w: number; lgas: Lga[] }[] = [
  { st: "FC", w: 33, lgas: [["AMAC", 45, 7.49, 9.05, 0.07], ["Bwari", 18, 7.38, 9.28, 0.05], ["Gwagwalada", 14, 7.08, 8.94, 0.04], ["Kuje", 10, 7.23, 8.86, 0.04], ["Kwali", 7, 7.02, 8.79, 0.04], ["Abaji", 6, 6.94, 8.5, 0.04]] },
  { st: "NA", w: 31, lgas: [["Karu", 34, 7.63, 8.99, 0.05], ["Keffi", 28, 7.87, 8.85, 0.035], ["Lafia", 20, 8.52, 8.49, 0.05], ["Akwanga", 10, 8.4, 8.91, 0.04], ["Nasarawa", 8, 7.71, 8.54, 0.04]] },
  { st: "NI", w: 7, lgas: [["Suleja", 75, 7.18, 9.18, 0.03], ["Chanchaga", 25, 6.55, 9.62, 0.04]] },
  { st: "KD", w: 6, lgas: [["Kaduna North", 60, 7.44, 10.53, 0.05], ["Zaria", 40, 7.7, 11.08, 0.05]] },
  { st: "PL", w: 4, lgas: [["Jos North", 100, 8.89, 9.9, 0.04]] },
  { st: "KO", w: 4, lgas: [["Lokoja", 100, 6.74, 7.8, 0.04]] },
  { st: "LA", w: 3, lgas: [["Ikeja", 100, 3.35, 6.6, 0.04]] },
  { st: "BE", w: 3, lgas: [["Makurdi", 100, 8.53, 7.73, 0.04]] },
];
const HOME: [string, number][] = [["FC", 55], ["NA", 45]];
const BOX = { x0: 6.85, x1: 8.7, y0: 8.35, y1: 9.45, nc: 37, nr: 22 };
export const MAP_COLS = BOX.nc;
export const MAP_ROWS = BOX.nr;

const EPOCH = Date.UTC(2024, 11, 1);
const idx = (y: number, m: number, d: number) => Math.round((Date.UTC(y, m, d) - EPOCH) / 86400000);
const dt = (i: number) => new Date(EPOCH + i * 86400000);
const idxMi = (mi: number) => idx(Math.floor(mi / 12), mi % 12, 1);
const miOf = (i: number) => {
  const d = dt(i);
  return d.getUTCFullYear() * 12 + d.getUTCMonth();
};
const urgIdx = (name?: string) => {
  const i = URG.findIndex((u) => u.name === name);
  return i < 0 ? 3 : i;
};
const nice = (m: number) => {
  for (const s of [4, 6, 10, 20, 40, 50, 100, 200, 400, 500, 1000, 2000]) if (m <= s) return s;
  return Math.ceil(m / 1000) * 1000;
};

export const TODAY = idx(2026, 10, 10);
export const NOW_MI = 2026 * 12 + 10;
export const MIN_MI = 2025 * 12;

export interface IncidentRecord {
  a: boolean; // SOS alert (true) or report (false)
  d: number; // day index
  st: string;
  lga: string;
  x: number;
  y: number;
  res: boolean;
  vn: boolean; // has a voice note
  cat?: string;
  urg?: string;
  other?: string;
}

let cache: IncidentRecord[] | null = null;

export function records(): IncidentRecord[] {
  if (cache) return cache;
  let s = 20261110;
  const rnd = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = <T,>(arr: [T, number][]): T => {
    let tot = 0;
    for (const x of arr) tot += x[1];
    let r = rnd() * tot;
    for (const x of arr) {
      if (x[1] <= 0) continue;
      r -= x[1];
      if (r <= 0) return x[0];
    }
    return arr[arr.length - 1][0];
  };
  const pois = (l: number) => {
    const L = Math.exp(-l);
    let k = 0;
    let p = 1;
    do {
      k++;
      p *= rnd();
    } while (p > L);
    return k - 1;
  };
  const gauss = () => {
    const u = Math.max(1e-9, rnd());
    const v = rnd();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  const byState: Record<string, (typeof AREAS)[number]> = {};
  AREAS.forEach((a) => (byState[a.st] = a));
  const areaPick = AREAS.map((a) => [a.st, a.w] as [string, number]);
  const recs: IncidentRecord[] = [];
  for (let d = 0; d <= TODAY; d++) {
    const date = dt(d);
    const mo = date.getUTCMonth();
    const dow = date.getUTCDay();
    const f = (0.6 + 0.6 * (d / TODAY)) * (dow === 5 || dow === 6 ? 1.3 : 1);
    const nA = pois(1.7 * f);
    const nR = pois(1.1 * f);
    const flood = mo >= 5 && mo <= 8 ? 5 : mo === 4 || mo === 9 ? 2 : 1;
    const catPick = CATS.map((c) => [c.name, c.name === "Flood" ? c.w * flood : c.w] as [string, number]);
    for (let k = 0; k < nA + nR; k++) {
      const isA = k < nA;
      const st = rnd() < 0.72 ? pick(HOME) : pick(areaPick);
      const area = byState[st];
      const L = area.lgas[pick(area.lgas.map((l, i) => [i, l[1]] as [number, number]))];
      const age = TODAY - d;
      const pRes = age < 1 ? 0.35 : age < 3 ? 0.7 : age < 14 ? 0.9 : 0.97;
      const r: IncidentRecord = {
        a: isA,
        d,
        st,
        lga: L[0],
        x: L[2] + gauss() * L[4],
        y: L[3] + gauss() * L[4] * 0.85,
        res: rnd() < pRes,
        vn: rnd() < (isA ? 0.35 : 0.12),
      };
      if (!isA) {
        r.cat = pick(catPick);
        const cdef = CATS.find((c) => c.name === r.cat)!;
        r.urg = pick(URG.map((x, i) => [x.name, cdef.u[i]] as [string, number]));
        if (r.cat === "Other") r.other = pick(OTHER);
      }
      recs.push(r);
    }
  }
  cache = recs;
  return recs;
}

export type Metric = "alerts" | "resolved" | "voice" | "reports";
export type Basis = "all" | "alerts" | "reports";

export interface OverviewFilters {
  view: "month" | "year";
  mi: number;
  metric: Metric;
  cat: string;
  urg: string;
  basis: Basis;
}

const pctN = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : null);
const pctTxt = (p: number | null, a: number) => (p === null ? (a ? "New" : "0%") : (p > 0 ? "↑ " : p < 0 ? "↓ " : "") + Math.abs(p) + "%");

export function computeOverview(S: OverviewFilters) {
  const recs = records();
  const isMonth = S.view === "month";

  // ---- Period windows
  let W: [number, number], Wp: [number, number], Cp: [number, number], span: [number, number] = [0, 0];
  let label: string, cmp: string, periodShort: string, cmpName: string, curName: string, prevName: string;
  if (isMonth) {
    const y = Math.floor(S.mi / 12);
    const m = S.mi % 12;
    const s0 = idxMi(S.mi);
    const mEnd = idxMi(S.mi + 1) - 1;
    const e0 = Math.min(mEnd, TODAY);
    const pmi = S.mi - 1;
    const pm = pmi % 12;
    const ps = idxMi(pmi);
    const pFull = idxMi(S.mi) - 1;
    const partial = e0 < mEnd;
    const pe = partial ? Math.min(ps + (e0 - s0), pFull) : pFull;
    W = [s0, e0];
    Wp = [ps, pe];
    Cp = [ps, pFull];
    span = [s0, mEnd];
    label = MONTHS_FULL[m] + " " + y + (partial ? ` (to ${MONTHS[m]} ${dt(e0).getUTCDate()})` : "");
    periodShort = MONTHS_FULL[m] + " " + y;
    cmpName = partial ? `${MONTHS[pm]} 1 – ${dt(pe).getUTCDate()}` : MONTHS_FULL[pm];
    cmp = "vs " + cmpName;
    curName = MONTHS_FULL[m];
    prevName = MONTHS_FULL[pm];
  } else {
    W = [idxMi(NOW_MI - 11), TODAY];
    Wp = [idxMi(NOW_MI - 23), idx(2025, 10, 10)];
    Cp = [idxMi(NOW_MI - 23), idxMi(NOW_MI - 11) - 1];
    label = "Dec 2025 – Nov 2026";
    periodShort = "last 12 months";
    cmpName = "the previous 12 months";
    cmp = "vs previous 12 months";
    curName = "Last 12 months";
    prevName = "Previous 12 months";
  }

  const repOk = (r: IncidentRecord, noCat = false, noUrg = false) =>
    !r.a && (noCat || !S.cat || r.cat === S.cat) && (noUrg || !S.urg || r.urg === S.urg);
  const repFilt = !!(S.cat || S.urg);
  const cur: IncidentRecord[] = [];
  const prev: IncidentRecord[] = [];
  const prevC: IncidentRecord[] = [];
  for (const r of recs) {
    if (r.d >= W[0] && r.d <= W[1]) cur.push(r);
    if (r.d >= Wp[0] && r.d <= Wp[1]) prev.push(r);
    if (r.d >= Cp[0] && r.d <= Cp[1]) prevC.push(r);
  }

  // ---- KPI cards
  const kp = (set: IncidentRecord[]) => {
    let al = 0, res = 0, vn = 0, rp = 0;
    for (const r of set) {
      if (r.vn) vn++;
      if (r.a) {
        al++;
        if (r.res) res++;
      } else if (repOk(r)) rp++;
    }
    return { al, res, vn, rp, rate: al ? res / al : 0 };
  };
  const K = kp(cur);
  const KP = kp(prev);
  const defs: { id: Metric; label: string; value: number; prev: number; icon: "alert" | "checkCircle" | "mic" | "file"; good: boolean }[] = [
    { id: "alerts", label: "Alerts", value: K.al, prev: KP.al, icon: "alert", good: false },
    { id: "resolved", label: "Resolved alerts", value: K.res, prev: KP.res, icon: "checkCircle", good: true },
    { id: "voice", label: "Voice notes", value: K.vn, prev: KP.vn, icon: "mic", good: false },
    { id: "reports", label: "Reports", value: K.rp, prev: KP.rp, icon: "file", good: false },
  ];
  const kpis = defs.map((d) => {
    const p = pctN(d.value, d.prev);
    let tone: "neutral" | "up" | "down" = "neutral";
    if (d.good && p !== null && p !== 0) tone = p > 0 ? "up" : "down";
    return { ...d, delta: pctTxt(p, d.value), sub: `vs ${d.prev} in ${cmpName}`, tone };
  });

  // ---- Trend chart
  const met = S.metric;
  const val = (r: IncidentRecord) =>
    met === "alerts" ? (r.a ? 1 : 0) : met === "resolved" ? (r.a && r.res ? 1 : 0) : met === "voice" ? (r.vn ? 1 : 0) : repOk(r) ? 1 : 0;
  const N = isMonth ? span[1] - span[0] + 1 : 12;
  const curV = new Array<number>(N).fill(0);
  const prevV = new Array<number>(N).fill(0);
  const curSlot = (d: number) => (isMonth ? d - span[0] : miOf(d) - (NOW_MI - 11));
  const prevSlot = (d: number) => (isMonth ? d - Cp[0] : miOf(d) - (NOW_MI - 23));
  for (const r of cur) {
    const i = curSlot(r.d);
    if (i >= 0 && i < N) curV[i] += val(r);
  }
  for (const r of prevC) {
    const i = prevSlot(r.d);
    if (i >= 0 && i < N) prevV[i] += val(r);
  }
  const prevLen = isMonth ? Math.min(N, Cp[1] - Cp[0] + 1) : 12;
  const elapsed = isMonth ? Math.max(0, Math.min(N, TODAY - span[0] + 1)) : 12;
  const shownCur = curV.slice(0, elapsed);
  const shownPrev = prevV.slice(0, prevLen);
  const mx = nice(Math.max(1, ...shownCur, ...shownPrev));
  const X = (i: number) => (N > 1 ? (i / (N - 1)) * 1000 : 500);
  const Y = (v: number) => 200 - (v / mx) * 190;
  const f1 = (n: number) => n.toFixed(1);
  const clampY = (y: number) => Math.max(0, Math.min(200, y));
  const smooth = (vals: number[]) => {
    if (!vals.length) return "";
    const p = vals.map((v, i) => [X(i), Y(v)]);
    let d = `M${f1(p[0][0])} ${f1(p[0][1])}`;
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[i - 1] || p[i];
      const p1 = p[i];
      const p2 = p[i + 1];
      const p3 = p[i + 2] || p2;
      const c1x = p1[0] + (p2[0] - p0[0]) / 6;
      const c1y = clampY(p1[1] + (p2[1] - p0[1]) / 6);
      const c2x = p2[0] - (p3[0] - p1[0]) / 6;
      const c2y = clampY(p2[1] - (p3[1] - p1[1]) / 6);
      d += ` C${f1(c1x)} ${f1(c1y)} ${f1(c2x)} ${f1(c2y)} ${f1(p2[0])} ${f1(p2[1])}`;
    }
    return d;
  };
  const linePath = smooth(shownCur);
  const areaPath = shownCur.length > 1 ? `${linePath} L${f1(X(shownCur.length - 1))} 200 L${f1(X(0))} 200 Z` : "";
  const prevPath = smooth(shownPrev);
  let peakI = 0;
  shownCur.forEach((v, i) => {
    if (v >= shownCur[peakI]) peakI = i;
  });
  const metricLabel = defs.find((d) => d.id === met)!.label;
  const noun = metricLabel.toLowerCase();
  const bucketName = (i: number) =>
    isMonth ? `${MONTHS[S.mi % 12]} ${i + 1}` : `${MONTHS_FULL[(NOW_MI - 11 + i) % 12]} ${Math.floor((NOW_MI - 11 + i) / 12)}`;
  const colLabel = (i: number) => {
    if (!isMonth) return MONTHS[(NOW_MI - 11 + i) % 12];
    const day = i + 1;
    return day === 1 || day % 5 === 0 ? String(day) : "";
  };
  const ticks = [0, mx / 2, mx].map((v, i) => ({ v: String(v), pos: (v / mx) * 95, dashed: i > 0 }));
  const total = shownCur.reduce((a, b) => a + b, 0);
  const avg = isMonth ? `${elapsed ? (total / elapsed).toFixed(1) : "0"} a day` : `${Math.round(total / 12)} a month`;
  const chart = {
    title: metricLabel + (isMonth ? " this month" : " by month"),
    sub: `${total} ${noun} · ${avg} on average`,
    curName,
    prevName,
    N,
    elapsed,
    prevLen,
    curV,
    prevV,
    peakI,
    linePath,
    areaPath,
    prevPath,
    ticks,
    yPct: (v: number) => (Y(v) / 200) * 100,
    bucketName,
    colLabel,
    noun,
    aria: "",
  };
  chart.aria = `Line chart: ${chart.title}, ${label}. ${chart.sub}. Busiest: ${bucketName(peakI)} with ${shownCur[peakI] || 0}.`;

  // ---- Resolution gauge
  const rate = K.al ? K.res / K.al : 0;
  const ptsD = Math.round((K.rate - KP.rate) * 100);
  const gauge = {
    rate,
    pct: K.al ? `${Math.round(rate * 100)}%` : "–",
    delta: KP.al ? (ptsD === 0 ? `Same as ${cmpName}` : `${ptsD > 0 ? "↑ " : "↓ "}${Math.abs(ptsD)} pts ${cmp}`) : "No earlier data",
    resolved: K.res,
    open: K.al - K.res,
  };

  // ---- Priority + categories
  const uc = [0, 0, 0, 0];
  for (const r of cur) if (repOk(r, false, true)) uc[urgIdx(r.urg)]++;
  const ut = uc.reduce((a, b) => a + b, 0);
  const priorities = URG.map((u, i) => ({ name: u.name, c: u.c, n: uc[i], pct: ut ? Math.round((uc[i] / ut) * 100) : 0 }));
  const urgSub = ut ? `${ut} reports · ${Math.round(((uc[0] + uc[1]) / ut) * 100)}% rated High or Critical` : "No reports match these filters";
  const cm: Record<string, number[]> = {};
  CATS.forEach((c) => (cm[c.name] = [0, 0, 0, 0]));
  const oth: Record<string, number> = {};
  for (const r of cur) {
    if (!repOk(r, true, false)) continue;
    cm[r.cat!][urgIdx(r.urg)]++;
    if (r.cat === "Other" && r.other) oth[r.other] = (oth[r.other] || 0) + 1;
  }
  const catList = CATS.map((c) => ({ name: c.name, u: cm[c.name], t: cm[c.name].reduce((a, b) => a + b, 0) }));
  const ordered = catList
    .filter((c) => c.name !== "Other")
    .sort((a, b) => b.t - a.t)
    .concat(catList.filter((c) => c.name === "Other"));
  const ctot = ordered.reduce((a, c) => a + c.t, 0);
  const cmx = Math.max(1, ...ordered.map((c) => c.t));
  const categories = ordered.map((c) => ({
    name: c.name,
    total: c.t,
    share: ctot ? `${Math.round((c.t / ctot) * 100)}%` : "0%",
    title: `${c.name}: ${c.t} reports (${c.u.map((n, j) => `${n} ${URG[j].name.toLowerCase()}`).join(", ")})`,
    segs: c.u.map((n, j) => ({ n, w: (n / cmx) * 100, c: URG[j].c })).filter((sg) => sg.n > 0),
  }));
  const otherLine = Object.keys(oth)
    .map((n) => [n, oth[n]] as [string, number])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map((o) => `${o[0]} (${o[1]})`)
    .join(" · ");

  // ---- Busiest days
  const wk = [0, 0, 0, 0, 0, 0, 0];
  for (const r of cur) if (repFilt ? repOk(r) : true) wk[(dt(r.d).getUTCDay() + 6) % 7]++;
  const wmx = Math.max(1, ...wk);
  let wPeak = 0;
  wk.forEach((n, i) => {
    if (n > wk[wPeak]) wPeak = i;
  });
  const week = wk.map((n, i) => ({ d: DAYS[i], n, h: (n / wmx) * 82, peak: i === wPeak }));
  const wsum = wk.reduce((a, b) => a + b, 0);
  const weekSub = wsum ? `Most incidents happen on ${DAYS_FULL[wPeak]} · ${periodShort}` : "No incidents in this period";

  // ---- Heat map
  const mapOk = (r: IncidentRecord) => (repFilt ? repOk(r) : S.basis === "all" ? true : S.basis === "alerts" ? r.a : !r.a);
  let grid = new Array<number>(BOX.nc * BOX.nr).fill(0);
  let outside = 0;
  const outSt: Record<string, number> = {};
  const lc: Record<string, number> = {};
  const lcp: Record<string, number> = {};
  for (const r of cur) {
    if (!mapOk(r)) continue;
    const key = `${r.lga}|${r.st}`;
    lc[key] = (lc[key] || 0) + 1;
    const c = Math.floor(((r.x - BOX.x0) / (BOX.x1 - BOX.x0)) * BOX.nc);
    const rr = Math.floor(((BOX.y1 - r.y) / (BOX.y1 - BOX.y0)) * BOX.nr);
    if (c < 0 || c >= BOX.nc || rr < 0 || rr >= BOX.nr) {
      outside++;
      outSt[r.st] = (outSt[r.st] || 0) + 1;
      continue;
    }
    grid[rr * BOX.nc + c]++;
  }
  for (const r of prev)
    if (mapOk(r)) {
      const key = `${r.lga}|${r.st}`;
      lcp[key] = (lcp[key] || 0) + 1;
    }
  for (let pass = 0; pass < 2; pass++) {
    const g2 = new Array<number>(grid.length).fill(0);
    for (let y = 0; y < BOX.nr; y++)
      for (let x = 0; x < BOX.nc; x++) {
        let acc = 0;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx;
            const yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= BOX.nc || yy >= BOX.nr) continue;
            acc += grid[yy * BOX.nc + xx] * (dx === 0 ? 2 : 1) * (dy === 0 ? 2 : 1);
          }
        g2[y * BOX.nc + x] = acc / 16;
      }
    grid = g2;
  }
  const gmx = Math.max(1e-9, ...grid);
  const LV: [number, string][] = [[0.04, "transparent"], [0.1, "rgba(253,224,71,.45)"], [0.2, "rgba(253,186,116,.7)"], [0.35, "rgba(251,146,60,.8)"], [0.5, "rgba(234,88,12,.85)"], [0.7, "rgba(222,42,50,.9)"], [0.85, "rgba(183,28,36,.95)"], [2, "rgba(138,18,24,1)"]];
  const cells = grid.map((v) => {
    const t = v / gmx;
    for (const lv of LV) if (t < lv[0]) return lv[1];
    return LV[LV.length - 1][1];
  });
  const pos = (lon: number, lat: number) => ({
    x: ((lon - BOX.x0) / (BOX.x1 - BOX.x0)) * 100,
    y: ((BOX.y1 - lat) / (BOX.y1 - BOX.y0)) * 100,
  });
  const places: { name: string; x: number; y: number; title: string }[] = [];
  AREAS.forEach((a) =>
    a.lgas.forEach((l) => {
      if (l[2] < BOX.x0 || l[2] > BOX.x1 || l[3] < BOX.y0 || l[3] > BOX.y1) return;
      const n = lc[`${l[0]}|${a.st}`] || 0;
      places.push({ name: l[0], ...pos(l[2], l[3]), title: `${l[0]}, ${STATE_NAMES[a.st]}: ${n} incidents` });
    }),
  );
  const regions = [
    { name: "FCT", ...pos(7.25, 8.62) },
    { name: "NASARAWA", ...pos(8.15, 8.72) },
    { name: "NIGER", ...pos(6.98, 9.38) },
  ];
  const outNames = Object.keys(outSt)
    .sort((a, b) => outSt[b] - outSt[a])
    .slice(0, 3)
    .map((c) => STATE_NAMES[c]);
  const basisWord = repFilt
    ? `${S.cat || "All"} reports${S.urg ? ` · ${S.urg} priority` : ""}`
    : S.basis === "all"
      ? "Alerts and reports"
      : S.basis === "alerts"
        ? "Alerts"
        : "Reports";

  // ---- Hotspots
  const hlist = Object.keys(lc)
    .map((k) => {
      const [name, st] = k.split("|");
      return { name, st, n: lc[k], p: lcp[k] || 0 };
    })
    .sort((a, b) => b.n - a.n)
    .slice(0, 7);
  const hmx = hlist.length ? hlist[0].n : 1;
  const hotspots = hlist.map((h, i) => ({
    rank: i + 1,
    name: h.name,
    state: STATE_NAMES[h.st],
    n: h.n,
    w: (h.n / hmx) * 100,
    d: pctTxt(pctN(h.n, h.p), h.n),
  }));

  return {
    label,
    periodShort,
    cmp,
    kpis,
    chart,
    gauge,
    priorities,
    urgSub,
    categories,
    otherLine,
    week,
    weekSub,
    weekAria: "Incidents by weekday. " + week.map((w) => `${w.d} ${w.n}`).join(", "),
    map: {
      cells,
      places,
      regions,
      caption: `${basisWord} · ${periodShort} · zoomed to where your incidents happen`,
      aria: `Heat map of ${basisWord.toLowerCase()} around FCT and Nasarawa. Top hotspots: ${hotspots
        .slice(0, 3)
        .map((h) => `${h.name} ${h.n}`)
        .join(", ")}`,
      outsideLine: outside ? `${outside} more outside this area (${outNames.join(", ")})` : "All incidents fall inside this area",
      showBasis: !repFilt,
    },
    hotspots,
  };
}

export type Overview = ReturnType<typeof computeOverview>;
