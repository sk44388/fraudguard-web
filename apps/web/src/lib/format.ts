const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

export function ago(iso: string | null | undefined) {
  if (!iso) return "";
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  const abs = Math.abs(diff);
  if (abs < 45) return "just now";
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  if (abs < 86400 * 7) return rtf.format(Math.round(diff / 86400), "day");
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export function stamp(iso: string | null | undefined) {
  if (!iso) return "";
  return new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function pct(x: number | null | undefined, digits = 0) {
  if (x === null || x === undefined) return "n/a";
  return `${(x * 100).toFixed(digits)}%`;
}

export function humanize(s: string | null | undefined) {
  if (!s) return "";
  return s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

export const categoryLabel: Record<string, string> = {
  phishing: "Phishing",
  spam: "Spam",
  benign: "Looks normal",
  suspicious: "Suspicious",
  otp_share_request: "Code share request",
  unexpected_otp: "Unexpected code",
  otp_caution: "Code, be careful",
  otp_normal: "Normal code",
  payment_scam: "Payment scam signs",
  payment_caution: "Be careful",
  payment_no_flags: "No warning signs",
  possible_fraud: "Possible fraud",
  unusual: "Unusual",
  normal: "Looks normal",
  malicious: "Known dangerous",
  no_known_threat: "No known threat",
  manipulated: "Possibly manipulated",
  ai_generated: "Possibly AI generated",
  no_strong_signs: "No strong signs",
  suspicious_account: "Suspicious account",
  unclear: "Unclear",
  likely_genuine: "Likely genuine",
  possible_impersonation: "Possible impersonation",
  some_similarity: "Some similarity",
  distinct: "Different profiles",
  same_account: "Same account",
};

export const catLabel = (c: string | null) => (c ? categoryLabel[c] ?? humanize(c) : "Pending");
