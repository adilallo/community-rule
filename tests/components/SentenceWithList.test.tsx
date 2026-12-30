import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { SentenceWithList } from "../../app/components/type/SentenceWithList";
import { missingPartsCases } from "../fixtures/missingPartsCases";

describe("SentenceWithList", () => {
  it("puts the list of every sentence in one box that breaks between words", () => {
    for (const { short } of missingPartsCases()) {
      const { container, unmount } = render(<SentenceWithList text={short} />);
      const box = container.querySelector(".inline-block")!;
      expect(container.firstChild!.textContent).toMatch(/^\S.* (for|covers) $/);
      expect(container.textContent).toMatch(/^\S.* (for|covers) \S.*\.$/);
      expect(box.textContent).toMatch(/^\S.*\.$/);
      expect(container.textContent).not.toMatch(/[\u00a0\u2060]/);
      unmount();
    }
  });

  it("keeps words before the last ones together", () => {
    const { container } = render(
      <SentenceWithList
        text={"What happens when\u00a0your community\u00a0disagrees?"}
      />,
    );
    expect(container.firstChild!.textContent).toBe(
      "What happens when\u00a0your ",
    );
    expect(container.querySelector(".inline-block")!.textContent).toBe(
      "community disagrees?",
    );
  });

  it("leaves other text as it is", () => {
    const { container } = render(
      <SentenceWithList text="Pick one of these." />,
    );
    expect(container.innerHTML).toBe("Pick one of these.");
  });
});
