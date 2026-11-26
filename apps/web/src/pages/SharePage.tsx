import { Navigate, useSearchParams } from "react-router-dom";
import { detect } from "@fraudguard/schemas";

export default function SharePage() {
  const [p] = useSearchParams();
  const body = [p.get("title"), p.get("text"), p.get("url")].filter(Boolean).join("\n").trim();
  const kind = detect(body);
  if (kind === "upi") return <Navigate replace to="/financial/payment" state={/^upi:/i.test(body) ? { text: body } : { upiId: body }} />;
  if (kind === "url") return <Navigate replace to="/messages/links" state={{ url: body, shared: true }} />;
  if (!kind) return <Navigate replace to="/" />;
  return <Navigate replace to={kind === "otp" ? "/messages/otp" : "/messages/sms"} state={{ text: body, shared: true }} />;
}
