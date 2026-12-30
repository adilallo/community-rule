import { PDF_LOGO_PIXELS } from "../create/ruleExport";
import { convertLogo } from "./convertLogo";

/** The logo as a square JPEG: a PDF takes no WebP or GIF. */
export function readPdfLogo(path: string): Promise<Uint8Array | null> {
  return convertLogo(path, (logo) =>
    logo
      .rotate()
      .resize(PDF_LOGO_PIXELS, PDF_LOGO_PIXELS, { fit: "cover" })
      .flatten({ background: "#fff" })
      .jpeg({ quality: 92 })
      .toBuffer(),
  );
}
