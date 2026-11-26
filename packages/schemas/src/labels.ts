import type { ModuleName, RiskBand } from "./common";

export const moduleLabel: Record<ModuleName, string> = {
  transaction: "Transaction",
  payment: "Payment",
  sms: "Message",
  otp: "One-time code",
  url: "Link",
  media_image: "Photo",
  media_video: "Video",
  profile: "Account",
  impersonation: "Impersonation",
};

export const bandLabel: Record<RiskBand, string> = {
  low: "Low risk",
  medium: "Medium risk",
  high: "High risk",
};
