import { describe, expect, it } from "vitest";
import { generateMetadata } from "../../app/(app)/create/[screenId]/page";
import { FLOW_STEP_ORDER } from "../../app/(app)/create/utils/flowSteps";

const titleOf = async (screenId: string) =>
  (await generateMetadata({ params: Promise.resolve({ screenId }) })).title;

describe("Page title of each create step", () => {
  it.each([...FLOW_STEP_ORDER, "edit-rule"])(
    "names the task on %s",
    async (step) => {
      expect(await titleOf(step)).toBe("Create rule");
    },
  );

  it("says so when there is no such step", async () => {
    expect(await titleOf("nope")).toBe("Page not found");
  });
});
