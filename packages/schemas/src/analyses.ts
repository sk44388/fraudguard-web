import { z } from "zod";
import { ModuleName, RiskBand, AnalysisStatus } from "./common";

const money = z.number().min(0).max(1e10);

export const TransactionType = z.enum(["PAYMENT", "TRANSFER", "CASH_OUT", "CASH_IN", "DEBIT"]);
export type TransactionType = z.infer<typeof TransactionType>;

export const TransactionInput = z.object({
  type: TransactionType,
  amount: money,
  hour: z.number().int().min(0).max(23),
  oldBalanceOrig: money,
  newBalanceOrig: money,
  oldBalanceDest: money,
  newBalanceDest: money,
  destIsMerchant: z.boolean().default(false),
  consent: z.literal(true),
});
export type TransactionInput = z.infer<typeof TransactionInput>;

const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || undefined);

export const PaymentInput = z.object({
  upiId: optText(255),
  payeeName: optText(120),
  claimedAs: optText(120),
  amount: money.optional(),
  text: optText(2000),
  direction: z.enum(["pay", "receive", "unsure"]).default("unsure"),
  collectRequest: z.boolean().default(false),
  consent: z.literal(true),
});
export type PaymentInput = z.input<typeof PaymentInput>;

export const SenderCategory = z.enum([
  "bank",
  "payments_app",
  "telecom",
  "ecommerce",
  "government",
  "social",
  "unknown_number",
  "other",
]);
export type SenderCategory = z.infer<typeof SenderCategory>;

export const MessageInput = z.object({
  text: z.string().trim().min(1).max(2000),
  mode: z.enum(["auto", "sms", "otp"]).default("auto"),
  senderCategory: SenderCategory.optional(),
  requestedCode: z.enum(["yes", "no", "unsure"]).optional(),
  source: z.enum(["paste", "share", "extension"]).default("paste"),
  consent: z.literal(true),
});
export type MessageInput = z.infer<typeof MessageInput>;

export const UrlInput = z.object({
  url: z.string().trim().min(3).max(2048),
  source: z.enum(["manual", "extension_tab", "extension_link", "share"]).default("manual"),
  consent: z.literal(true),
});
export type UrlInput = z.infer<typeof UrlInput>;

export const Platform = z.enum(["instagram", "x", "facebook", "linkedin", "tiktok", "telegram", "other"]);

export const ProfileInput = z.object({
  platform: Platform,
  profileUrl: z.string().trim().max(500).optional(),
  username: z.string().trim().min(1).max(100),
  fullName: z.string().trim().max(150).default(""),
  bio: z.string().max(1000).default(""),
  followers: z.number().int().min(0).max(1e10),
  following: z.number().int().min(0).max(1e10),
  posts: z.number().int().min(0).max(1e8),
  hasProfilePicture: z.boolean(),
  hasExternalUrl: z.boolean(),
  isPrivate: z.boolean().default(false),
  accountAgeDays: z.number().int().min(0).max(10000).optional(),
  consent: z.literal(true),
});
export type ProfileInput = z.infer<typeof ProfileInput>;

export const ProfileRef = z.object({
  platform: Platform,
  username: z.string().trim().min(1).max(100),
  fullName: z.string().trim().max(150).default(""),
  bio: z.string().max(1000).default(""),
  profileUrl: z.string().trim().max(500).optional(),
});

export const ImpersonationInput = z.object({
  reference: ProfileRef,
  suspect: ProfileRef,
  consent: z.literal(true),
});
export type ImpersonationInput = z.infer<typeof ImpersonationInput>;

export const MediaKind = z.enum(["image", "video"]);

export const AnalysisListQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  module: ModuleName.optional(),
  riskBand: RiskBand.optional(),
  status: AnalysisStatus.optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
});
export type AnalysisListQuery = z.infer<typeof AnalysisListQuery>;

export const FeedbackInput = z.object({
  verdict: z.enum(["correct", "false_positive", "false_negative", "unsure"]),
  note: z.string().max(500).optional(),
});
export type FeedbackInput = z.infer<typeof FeedbackInput>;
