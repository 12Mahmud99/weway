import { z } from "zod";

export const sendRequestSchema = z
  .object({
    username: z.string().trim().toLowerCase().optional(),
    email: z.string().trim().toLowerCase().email().optional(),
  })
  .refine((v) => Boolean(v.username) || Boolean(v.email), {
    message: "Provide a username or email",
  });

export const respondRequestSchema = z.object({
  requestId: z.string().min(1, "requestId is required"),
  action: z.enum(["accept", "decline"]),
});

export const blockSchema = z
  .object({
    username: z.string().trim().toLowerCase().optional(),
    id: z.string().optional(),
  })
  .refine((v) => Boolean(v.username) || Boolean(v.id), {
    message: "Provide a username or id",
  });

export const shareLocationSchema = z.object({
  shareLocation: z.boolean(),
});

export const pushTokenSchema = z.object({
  token: z.string().min(1, "Push token is required"),
});

export type SendRequestInput = z.infer<typeof sendRequestSchema>;
export type RespondRequestInput = z.infer<typeof respondRequestSchema>;
export type BlockInput = z.infer<typeof blockSchema>;
export type ShareLocationInput = z.infer<typeof shareLocationSchema>;
export type PushTokenInput = z.infer<typeof pushTokenSchema>;