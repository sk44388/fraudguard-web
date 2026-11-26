import type { SenderCategory } from "@fraudguard/schemas";

export const senderOptions: { value: SenderCategory | ""; label: string }[] = [
  { value: "", label: "Not sure" },
  { value: "bank", label: "A bank" },
  { value: "payments_app", label: "A payments app (UPI, wallet)" },
  { value: "telecom", label: "Mobile network" },
  { value: "ecommerce", label: "Shopping or delivery" },
  { value: "government", label: "Government service" },
  { value: "social", label: "Social or messaging app" },
  { value: "unknown_number", label: "A personal phone number" },
  { value: "other", label: "Something else" },
];

export function SenderSelect({ value, onChange, id }: { value: string; onChange: (v: SenderCategory | "") => void; id: string }) {
  return (
    <select id={id} className="select" value={value} onChange={(e) => onChange(e.target.value as SenderCategory | "")}>
      {senderOptions.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
