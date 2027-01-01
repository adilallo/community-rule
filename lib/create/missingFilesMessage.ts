import recommendations from "../../messages/en/create/customRule/recommendations.json";
import publish from "../../messages/en/create/reviewAndComplete/publish.json";
import upload from "../../messages/en/create/upload.json";
import { joinNames } from "./missingParts";
import { ruleFiles } from "./ruleFiles";

/**
 * What a refused save says: which values and agreements to open. Each of them
 * asks for its own file there.
 *
 * @param missingFiles The addresses the server named.
 */
export function missingFilesMessage(
  document: unknown,
  missingFiles: readonly string[],
): string {
  const titles = new Set(
    ruleFiles(document).flatMap(({ address, cardTitle }) =>
      cardTitle && missingFiles.includes(address) ? [cardTitle] : [],
    ),
  );
  if (titles.size === 0) return upload.errors.gone;
  const message =
    missingFiles.length > 1 ? publish.filesGone : publish.fileGone;
  return message.replace("{cards}", () =>
    joinNames([...titles], recommendations.missingParts.and),
  );
}
