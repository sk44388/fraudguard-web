import { z } from "zod";

export const ModuleName = z.enum([
  "transaction",
  "payment",
  "sms",
  "otp",
  "url",
  "media_image",
  "media_video",
  "profile",
  "impersonation",
]);
export type ModuleName = z.infer<typeof ModuleName>;

export const RiskBand = z.enum(["low", "medium", "high"]);
export type RiskBand = z.infer<typeof RiskBand>;

export const AnalysisStatus = z.enum(["queued", "running", "done", "failed"]);
export type AnalysisStatus = z.infer<typeof AnalysisStatus>;

export const ScoreKind = z.enum(["calibrated", "raw"]);

export const Reason = z.object({
  code: z.string(),
  label: z.string(),
  detail: z.string().optional(),
  weight: z.number().optional(),
  direction: z.enum(["up", "down"]).optional(),
  spans: z.array(z.tuple([z.number().int(), z.number().int()])).optional(),
});
export type Reason = z.infer<typeof Reason>;

export const Signal = z.object({
  source: z.string(),
  verdict: z.string(),
  score: z.number().nullable().optional(),
  available: z.boolean(),
  note: z.string().optional(),
});
export type Signal = z.infer<typeof Signal>;

export const AnalysisResult = z.object({
  analysisId: z.string(),
  module: ModuleName,
  status: AnalysisStatus,
  category: z.string().nullable(),
  riskBand: RiskBand.nullable(),
  score: z.number().min(0).max(1).nullable(),
  scoreKind: ScoreKind.nullable(),
  reasons: z.array(Reason),
  signals: z.array(Signal),
  limitations: z.array(z.string()),
  recommendedActions: z.array(z.string()),
  modelVersion: z.string().nullable(),
  summary: z.string().nullable(),
  inputPreview: z.string().nullable(),
  alertId: z.string().nullable(),
  error: z.string().nullable(),
  createdAt: z.string(),
  completedAt: z.string().nullable(),
});
export type AnalysisResult = z.infer<typeof AnalysisResult>;

export const Paginated = <T extends z.ZodTypeAny>(item: T) =>
  z.object({
    items: z.array(item),
    total: z.number().int(),
    page: z.number().int(),
    pageSize: z.number().int(),
  });

export const PageQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const ApiError = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
    requestId: z.string().optional(),
  }),
});
export type ApiError = z.infer<typeof ApiError>;
