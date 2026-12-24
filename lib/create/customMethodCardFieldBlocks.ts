import { z } from "zod";

/** Serializable custom field blocks for a user-authored method card (wizard step 3). */
export type CustomMethodCardFieldBlock =
  | {
      kind: "text";
      id: string;
      blockTitle: string;
      placeholderText: string;
    }
  | {
      kind: "badges";
      id: string;
      blockTitle: string;
      options: string[];
    }
  | {
      kind: "upload";
      id: string;
      blockTitle: string;
      fileName?: string;
      /** App path from `POST /api/uploads` (e.g. `/api/uploads/{uuid}`). */
      assetUrl?: string;
    }
  | {
      kind: "proportion";
      id: string;
      blockTitle: string;
      defaultPercent: number;
    };

export function facetBlockHasContent(block: CustomMethodCardFieldBlock): boolean {
  switch (block.kind) {
    case "text":
      return block.placeholderText.trim().length > 0;
    case "badges":
      return block.options.length > 0;
    case "proportion":
      return true;
    case "upload":
      return Boolean(block.fileName?.trim() || block.assetUrl?.trim());
  }
}

const customMethodTextBlockSchema = z
  .object({
    kind: z.literal("text"),
    id: z.string().max(80),
    blockTitle: z.string().max(200),
    placeholderText: z.string().max(8000),
  })
  .strict();

/** The server refuses a section with more choices than this. */
export const MAX_PART_CHOICES = 50;

const customMethodBadgesBlockSchema = z
  .object({
    kind: z.literal("badges"),
    id: z.string().max(80),
    blockTitle: z.string().max(200),
    options: z.array(z.string().max(200)).max(MAX_PART_CHOICES),
  })
  .strict();

const customMethodUploadBlockSchema = z
  .object({
    kind: z.literal("upload"),
    id: z.string().max(80),
    blockTitle: z.string().max(200),
    fileName: z.string().max(500).optional(),
    assetUrl: z.string().max(512).optional(),
  })
  .strict();

const customMethodProportionBlockSchema = z
  .object({
    kind: z.literal("proportion"),
    id: z.string().max(80),
    blockTitle: z.string().max(200),
    defaultPercent: z.number().int().min(1).max(100),
  })
  .strict();

export const customMethodCardFieldBlockSchema = z.discriminatedUnion("kind", [
  customMethodTextBlockSchema,
  customMethodBadgesBlockSchema,
  customMethodUploadBlockSchema,
  customMethodProportionBlockSchema,
]);

/** A draft with more added parts than this on one card is refused by the server. */
export const MAX_ADDED_PARTS = 30;

export const customMethodCardFieldBlocksByIdSchema = z
  .record(z.string().max(80), z.array(customMethodCardFieldBlockSchema).max(MAX_ADDED_PARTS))
  .optional();
