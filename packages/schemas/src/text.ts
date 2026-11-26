import type { AnalysisResult, Reason } from "./common";

export type TextKind = "upi" | "url" | "otp" | "sms";

const VPA = /^[a-z0-9][a-z0-9.\-_]+@[a-z][a-z0-9]+$/i;
const URL_ONLY = /^(https?:\/\/|www\.)\S+$|^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i;
const OTP = /\b(otp|one[\s-]?time|verification code|login code|security code)\b/i;

export function detect(raw: string): TextKind | null {
  const t = raw.trim();
  if (!t) return null;
  if (/^upi:\/\//i.test(t) || VPA.test(t)) return "upi";
  if (URL_ONLY.test(t)) return "url";
  if (OTP.test(t)) return "otp";
  return "sms";
}

const PARTS: { name: string; rx: RegExp }[] = [
  { name: "link", rx: /(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|in|co|io|ly|me|info|xyz|top|site|online|link|live|club|biz|uk|us|app|shop|cc)(?:\/\S*)?\b/gi },
  { name: "UPI ID", rx: /\b[a-z0-9][a-z0-9.\-_]+@[a-z][a-z0-9]+\b(?!\.)/gi },
  { name: "amount", rx: /(?:rs\.?|inr|₹)\s?\d[\d,]*(?:\.\d+)?/gi },
  { name: "phone number", rx: /(?<!\d)\+?\d[\d -]{8,}\d(?!\d)/g },
  { name: "code", rx: /(?<![\d.,+-])\b\d{4,8}\b(?![\d,-]|\.\d)/g },
];

export type Part = { s: number; e: number; name: string };

export function parts(text: string): Part[] {
  const found: Part[] = [];
  for (const { name, rx } of PARTS)
    for (const m of text.matchAll(rx)) {
      const s = m.index ?? 0;
      const e = s + m[0].replace(/[.,;:!?)"']+$/, "").length;
      if (!found.some((f) => s < f.e && e > f.s)) found.push({ s, e, name });
    }
  return found.sort((a, b) => a.s - b.s);
}

export function tally(found: Part[]) {
  const by = new Map<string, number>();
  for (const f of found) by.set(f.name, (by.get(f.name) ?? 0) + 1);
  return [...by].map(([k, v]) => `${v} ${k}${v > 1 ? "s" : ""}`).join(", ");
}

export function ordered(r: AnalysisResult): Reason[] {
  const up = r.reasons.filter((x) => x.direction === "up");
  const rest = r.reasons.filter((x) => x.direction !== "up");
  return r.riskBand === "low" ? [...rest, ...up] : [...up, ...rest];
}

export function numbers(r: AnalysisResult) {
  const out = new Map<string, number>();
  for (const x of ordered(r)) if (x.direction === "up" && x.spans?.length) out.set(x.code, out.size + 1);
  return out;
}

const WORDS = "sms.model_words";
const SITE = "url.site";

export type Piece = { text: string; kind: "plain" | "site" | "soft" | "mark"; codes: string[]; label: string };

export function pieces(text: string, r: AnalysisResult): Piece[] {
  const n = numbers(r);
  const marks = r.reasons
    .filter((x) => x.direction === "up" || x.code === SITE)
    .flatMap((x) => (x.spans ?? []).map(([s, e]) => ({ s, e, code: x.code })));
  const edges = [...new Set([0, text.length, ...marks.flatMap((m) => [m.s, m.e])])].filter((i) => i >= 0 && i <= text.length).sort((a, b) => a - b);
  return edges.slice(0, -1).map((s, i) => {
    const e = edges[i + 1]!;
    const on = marks.filter((m) => m.s <= s && m.e >= e);
    const codes = [...new Set(on.map((m) => m.code))].filter((c) => c !== SITE);
    const ends = [...new Set(on.filter((m) => m.e === e && n.has(m.code)).map((m) => n.get(m.code)!))];
    const kind = codes.length ? (codes.every((c) => c === WORDS) ? "soft" : "mark") : on.length ? "site" : "plain";
    return { text: text.slice(s, e), kind, codes, label: ends.sort((a, b) => a - b).join(", ") };
  });
}
