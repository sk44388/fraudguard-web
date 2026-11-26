import { z } from "zod";
import { ModuleName, RiskBand } from "./common";
import { Role } from "./auth";

export const AlertStatus = z.enum(["open", "in_review", "resolved", "dismissed"]);
export type AlertStatus = z.infer<typeof AlertStatus>;

export const Resolution = z.enum(["confirmed_threat", "false_positive", "benign", "insufficient_info"]);

export const Alert = z.object({
  id: z.string(),
  analysisId: z.string(),
  userId: z.string(),
  ownerName: z.string().nullable(),
  module: ModuleName,
  severity: RiskBand,
  title: z.string(),
  status: AlertStatus,
  resolution: Resolution.nullable(),
  assignee: z.object({ id: z.string(), name: z.string() }).nullable(),
  noteCount: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Alert = z.infer<typeof Alert>;

export const AlertListQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: AlertStatus.optional(),
  severity: RiskBand.optional(),
  module: ModuleName.optional(),
  scope: z.enum(["mine", "queue", "assigned"]).default("mine"),
});
export type AlertListQuery = z.infer<typeof AlertListQuery>;

export const AlertUpdateInput = z.object({
  status: AlertStatus.optional(),
  resolution: Resolution.nullable().optional(),
  assignToMe: z.boolean().optional(),
  unassign: z.boolean().optional(),
});
export type AlertUpdateInput = z.infer<typeof AlertUpdateInput>;

export const CaseNote = z.object({
  id: z.string(),
  alertId: z.string(),
  author: z.object({ id: z.string(), name: z.string(), role: Role }),
  body: z.string(),
  createdAt: z.string(),
});
export type CaseNote = z.infer<typeof CaseNote>;

export const CaseNoteInput = z.object({
  body: z.string().trim().min(1).max(2000),
});

export const ReportInput = z.object({
  title: z.string().trim().min(1).max(120).default("FraudGuard summary"),
  format: z.enum(["pdf", "csv"]).default("pdf"),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  modules: z.array(ModuleName).optional(),
  minRisk: RiskBand.optional(),
});
export type ReportInput = z.infer<typeof ReportInput>;

export const Report = z.object({
  id: z.string(),
  title: z.string(),
  format: z.enum(["pdf", "csv"]),
  rowCount: z.number().int(),
  createdAt: z.string(),
  filters: z.record(z.unknown()),
});
export type Report = z.infer<typeof Report>;

export const AuditEntry = z.object({
  id: z.string(),
  actor: z.object({ id: z.string(), name: z.string() }).nullable(),
  action: z.string(),
  target: z.string().nullable(),
  meta: z.record(z.unknown()),
  ip: z.string().nullable(),
  createdAt: z.string(),
});
export type AuditEntry = z.infer<typeof AuditEntry>;

export const AdminUserUpdate = z.object({
  role: Role.optional(),
  status: z.enum(["active", "disabled"]).optional(),
});

export const Overview = z.object({
  totals: z.object({
    analyses: z.number().int(),
    high: z.number().int(),
    openAlerts: z.number().int(),
    last7d: z.number().int(),
  }),
  byModule: z.array(z.object({ module: ModuleName, count: z.number().int(), high: z.number().int() })),
  daily: z.array(z.object({ date: z.string(), low: z.number().int(), medium: z.number().int(), high: z.number().int() })),
});
export type Overview = z.infer<typeof Overview>;

export const ServiceHealth = z.object({
  api: z.literal("ok"),
  db: z.enum(["ok", "down"]),
  ai: z.enum(["ok", "down"]),
  models: z.array(
    z.object({ module: z.string(), version: z.string().nullable(), loaded: z.boolean() })
  ),
  providers: z.array(z.object({ name: z.string(), configured: z.boolean() })),
  time: z.string(),
});
export type ServiceHealth = z.infer<typeof ServiceHealth>;
