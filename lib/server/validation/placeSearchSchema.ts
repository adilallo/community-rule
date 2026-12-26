import { z } from "zod";

export const placeSearchSchema = z.object({
  text: z.string().trim().min(2).max(200),
});
