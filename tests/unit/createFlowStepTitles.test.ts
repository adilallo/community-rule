import { describe, expect, it } from "vitest";
import { generateMetadata } from "../../app/(app)/create/[screenId]/page";
import { FLOW_STEP_ORDER } from "../../app/(app)/create/utils/flowSteps";

const titleOf = async (screenId: string) =>
  (await generateMetadata({ params: Promise.resolve({ screenId }) })).title;

describe("Page title of each create step", () => {
  it("is the step's own heading, followed by the site name", async () => {
    expect(await titleOf("community-name")).toEqual({
      absolute: "What is your community called? — CommunityRule",
    });
  });

  it("is different on every step", async () => {
    const titles = await Promise.all(
      [...FLOW_STEP_ORDER, "edit-rule"].map(async (step) =>
        JSON.stringify(await titleOf(step)),
      ),
    );
    expect(new Set(titles).size).toBe(titles.length);
  });
});
