import { describe, it, expect } from "vitest";
import messages from "../../messages/en/index";

describe("create footer messages", () => {
  it("exposes confirmName for the community-name footer CTA", () => {
    expect(messages.create.footer.confirmName).toBe("Confirm name");
  });

  it("exposes confirmDescription for the community-context footer CTA", () => {
    expect(messages.create.footer.confirmDescription).toBe(
      "Confirm description",
    );
  });

  it("exposes confirmPlace for a picked place", () => {
    expect(messages.create.footer.confirmPlace).toBe("Confirm place");
  });

  it("exposes confirmSize for the community-size footer CTA", () => {
    expect(messages.create.footer.confirmSize).toBe("Confirm size");
  });

  it("exposes Continue for the final-review footer CTA", () => {
    expect(messages.create.footer.continue).toBe("Continue");
  });

  it("exposes Cancel and Save changes for the edit-rule footer", () => {
    expect(messages.create.footer.cancelEdit).toBe("Cancel");
    expect(messages.create.footer.saveEdit).toBe("Save changes");
  });

  it("exposes Continue and Skip for the setup questions step", () => {
    expect(messages.create.footer.continue).toBe("Continue");
    expect(messages.create.footer.skip).toBe("Skip");
  });

  it("exposes Skip for optional community steps", () => {
    expect(messages.create.footer.skip).toBe("Skip");
    expect(messages.create.footer.submitEmail).toBe("Send the link");
  });

  it("exposes Confirm values for the core-values footer CTA", () => {
    expect(messages.create.footer.confirmCoreValues).toBe("Confirm values");
  });
});
