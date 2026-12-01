export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function maskName(n: string): string {
  return n
    .split(" ")
    .map((w) => w.slice(0, 2) + "*".repeat(Math.max(2, w.length - 2)))
    .join(" ");
}

export function maskWord(n: string): string {
  return n.slice(0, 2) + "*".repeat(Math.max(2, n.length - 2));
}

export function maskPhone(p: string): string {
  return p.slice(0, 8) + " ••• ••" + p.slice(-2);
}

export function initials(name: string, max = 3): string {
  return name
    .replace("Rev. Fr. ", "")
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, max);
}

/** Formats raw digits as a Nigerian number: "+234 803 555 0142". */
export function formatNgPhone(raw: string): string {
  const d = raw.replace(/\D/g, "").replace(/^0/, "");
  return `+234 ${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`.trim();
}

export function phoneDigitsError(raw: string, emptyMsg: string, badMsg: string): string | undefined {
  const d = raw.replace(/\D/g, "");
  if (!d) return emptyMsg;
  if (d.length < 10 || d.length > 11) return badMsg;
  return undefined;
}

export function plural(n: number, one: string, many = one + "s"): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** Pseudo QR grid (21×21) seeded from a code, with real finder patterns. Visual only. */
export function qrCells(code: string): boolean[] {
  let s = 0;
  for (let i = 0; i < code.length; i++) s = (s * 31 + code.charCodeAt(i)) | 0;
  const N = 21;
  const cells: boolean[] = [];
  const finder = (r: number, c: number) => {
    const F = [
      [0, 0],
      [0, 14],
      [14, 0],
    ];
    for (const f of F) {
      if (r >= f[0] && r < f[0] + 7 && c >= f[1] && c < f[1] + 7) {
        const rr = r - f[0];
        const cc = c - f[1];
        return rr === 0 || rr === 6 || cc === 0 || cc === 6 || (rr >= 2 && rr <= 4 && cc >= 2 && cc <= 4) ? 1 : 0;
      }
    }
    return -1;
  };
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      const f = finder(r, c);
      let on: number;
      if (f >= 0) on = f;
      else if (
        (r === 7 && c < 8) ||
        (c === 7 && r < 8) ||
        (r === 7 && c > 12) ||
        (c === 13 && r < 8) ||
        (r === 13 && c < 8) ||
        (c === 7 && r > 12)
      )
        on = 0;
      else {
        s = (s * 1103515245 + 12345) | 0;
        on = (s >>> 16) & 1;
      }
      cells.push(on === 1);
    }
  return cells;
}
