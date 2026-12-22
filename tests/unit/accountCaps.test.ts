import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ACCOUNT_NEW_RULES_PER_DAY,
  ACCOUNT_RULE_CAP_MESSAGE,
  RULE_READER_CAP_MESSAGE,
  capReached,
  readerCapReached,
} from "../../lib/server/accountCaps";
import { MAX_STAKEHOLDER_EMAILS } from "../../lib/create/stakeholderLimits";

describe("account caps", () => {
  it("caps a Rule at 300 readers with the organizer message", () => {
    expect(MAX_STAKEHOLDER_EMAILS).toBe(300);
    const res = readerCapReached();
    expect(res.status).toBe(400);
  });

  it("points daily Rule caps at Ask an organizer", async () => {
    expect(ACCOUNT_NEW_RULES_PER_DAY).toBe(20);
    const res = capReached(ACCOUNT_RULE_CAP_MESSAGE);
    expect(res.status).toBe(429);
    const body = (await res.json()) as { error: { message: string } };
    expect(body.error.message).toContain("Ask an organizer");
  });

  it("uses the decided 300-reader copy", async () => {
    const res = readerCapReached();
    const body = (await res.json()) as { error: { message: string } };
    expect(body.error.message).toBe(RULE_READER_CAP_MESSAGE);
    expect(body.error.message).toContain("300 people");
  });
});

describe("publishRuleBodySchema community name", () => {
  afterEach(() => {
    vi.resetModules();
  });

  it("refuses a community name over 48 characters", async () => {
    const { publishRuleBodySchema } = await import(
      "../../lib/server/validation/createFlowSchemas"
    );
    const parsed = publishRuleBodySchema.safeParse({
      title: "A".repeat(49),
      document: {},
    });
    expect(parsed.success).toBe(false);
  });

  it("accepts a community name of 48 characters", async () => {
    const { publishRuleBodySchema } = await import(
      "../../lib/server/validation/createFlowSchemas"
    );
    const parsed = publishRuleBodySchema.safeParse({
      title: "A".repeat(48),
      document: {},
    });
    expect(parsed.success).toBe(true);
  });
});
