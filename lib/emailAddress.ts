import { z } from "zod";

/** A bare address, trimmed and lowercased. A name or a comment around it is refused. */
export const emailAddressSchema = z
  .string()
  .max(320)
  .trim()
  .toLowerCase()
  .email();
