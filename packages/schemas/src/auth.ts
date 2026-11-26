import { z } from "zod";

export const Role = z.enum(["user", "analyst", "admin"]);
export type Role = z.infer<typeof Role>;

export const ClientKind = z.enum(["web", "desktop", "mobile", "extension"]);
export type ClientKind = z.infer<typeof ClientKind>;

const password = z
  .string()
  .min(10, "Use at least 10 characters")
  .max(200)
  .refine((v) => /[a-zA-Z]/.test(v) && /[0-9]/.test(v), "Mix letters and numbers");

export const RegisterInput = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().toLowerCase().email().max(200),
  password,
  client: ClientKind.default("web"),
});
export type RegisterInput = z.infer<typeof RegisterInput>;

export const LoginInput = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(200),
  client: ClientKind.default("web"),
});
export type LoginInput = z.infer<typeof LoginInput>;

export const RefreshInput = z.object({
  refreshToken: z.string().optional(),
});

export const Preferences = z.object({
  saveMessageText: z.boolean().default(false),
  mediaRetentionDays: z.number().int().min(0).max(30).default(1),
  emailAlerts: z.boolean().default(false),
  desktopNotifications: z.boolean().default(true),
});
export type Preferences = z.infer<typeof Preferences>;

export const User = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: Role,
  status: z.enum(["active", "disabled"]),
  emailVerified: z.boolean(),
  preferences: Preferences,
  createdAt: z.string(),
});
export type User = z.infer<typeof User>;

export const AuthResponse = z.object({
  user: User,
  accessToken: z.string(),
  accessTokenExpiresAt: z.string(),
  refreshToken: z.string().optional(),
});
export type AuthResponse = z.infer<typeof AuthResponse>;

export const UpdateMeInput = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  preferences: Preferences.partial().optional(),
});
export type UpdateMeInput = z.infer<typeof UpdateMeInput>;

export const ChangePasswordInput = z.object({
  currentPassword: z.string().min(1),
  newPassword: password,
});

export const Session = z.object({
  id: z.string(),
  client: ClientKind,
  userAgent: z.string().nullable(),
  createdAt: z.string(),
  lastUsedAt: z.string(),
  current: z.boolean(),
});
export type Session = z.infer<typeof Session>;

export const VerifyEmailInput = z.object({ code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code") });

export const ForgotPasswordInput = z.object({ email: z.string().trim().toLowerCase().email() });

export const ResetPasswordInput = z.object({
  email: z.string().trim().toLowerCase().email(),
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
  newPassword: password,
});
