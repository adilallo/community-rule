import { z } from "zod";

/** POST /api/visits. What it says is checked again in lib/server/visitCounts.ts. */
export const visitSchema = z.object({
  path: z.string().startsWith("/"),
  from: z.string().optional(),
});
