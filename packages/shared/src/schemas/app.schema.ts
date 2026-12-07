import { z } from 'zod';

export const AppPingResponseSchema = z.object({
  ok: z.literal(true),
  appVersion: z.string(),
  platform: z.string(),
  electronVersion: z.string(),
  nodeVersion: z.string(),
  timestamp: z.string().datetime(),
});

export type AppPingResponse = z.infer<typeof AppPingResponseSchema>;
