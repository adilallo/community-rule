/**
 * Makes one PDF for the app or the hourly job and ends.
 * `lib/server/rulePdfProcess.ts` starts it, sends the Rule as a message and
 * reads the PDF from stdout. The image has it as a bundle.
 */
import { makeRulePdf, type RulePdfInput } from "../lib/server/rulePdf";

// Once the one who asked is gone, nobody would stop this one any more.
const end = () => process.exit(1);
process.once("disconnect", end);
if (!process.connected) end();

process.once("message", async (input) => {
  const pdf = await makeRulePdf(input as RulePdfInput);
  process.stdout.write(pdf, () => process.exit());
});
