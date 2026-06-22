import { z } from "zod";

// Auth type schemas
export const apiKeyAuthSchema = z.object({
  type: z.literal("apiKey"),
  apiKey: z.string().min(1, "API key is required"),
});

export const basicAuthSchema = z.object({
  type: z.literal("basic"),
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export const bearerAuthSchema = z.object({
  type: z.literal("bearer"),
  token: z.string().min(1, "Token is required"),
});

export const noAuthSchema = z.object({
  type: z.literal("none"),
});

// Union of all auth types
export const esAuthSchema = z.discriminatedUnion("type", [
  apiKeyAuthSchema,
  basicAuthSchema,
  bearerAuthSchema,
  noAuthSchema,
]);

// Main ES config schema
export const esConfigSchema = z.object({
  endpoint: z.string().url("Must be a valid URL"),
  auth: esAuthSchema,
  verifyTls: z.boolean().default(true),
  defaultIndex: z.string().optional(),
});

export type EsConfig = z.infer<typeof esConfigSchema>;
export type EsAuth = z.infer<typeof esAuthSchema>;

// Request schema for API proxy routes
export const esProxyRequestSchema = z.object({
  config: esConfigSchema,
  index: z.string().optional(),
  body: z.any().optional(), // Allow any DSL for flexibility
});

export type EsProxyRequest = z.infer<typeof esProxyRequestSchema>;

// Common response schema
export const esErrorResponseSchema = z.object({
  ok: z.literal(false),
  status: z.number(),
  type: z.string().optional(),
  reason: z.string(),
});

export const esSuccessResponseSchema = z.object({
  ok: z.literal(true),
  data: z.any(),
});

export const esResponseSchema = z.discriminatedUnion("ok", [
  esErrorResponseSchema,
  esSuccessResponseSchema,
]);

export type EsErrorResponse = z.infer<typeof esErrorResponseSchema>;
export type EsSuccessResponse<T = unknown> = z.infer<typeof esSuccessResponseSchema> & { data: T };
export type EsResponse<T = unknown> = EsErrorResponse | EsSuccessResponse<T>;
