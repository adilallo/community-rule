import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import Accordion from "../../../app/components/layout/Accordion";

describe("Accordion", () => {
  it("toggles panel content", async () => {
    const user = userEvent.setup();

    render(
      <Accordion title="Question" defaultOpen={false}>
        Answer copy
      </Accordion>,
    );

    expect(screen.queryByText("Answer copy")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Question" }));

    expect(screen.getByText("Answer copy")).toBeInTheDocument();
  });

  it("points at the answer only while it is on the page", async () => {
    const user = userEvent.setup();
    render(<Accordion title="Question">Answer copy</Accordion>);

    const button = screen.getByRole("button", { name: "Question" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).not.toHaveAttribute("aria-controls");

    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(
      document.getElementById(button.getAttribute("aria-controls") ?? ""),
    ).toHaveTextContent("Answer copy");
  });

  it("takes its size from the prop and a larger one from className", () => {
    const { container } = render(
      <Accordion size="s" className="lg:accordion-m" title="Question">
        Answer copy
      </Accordion>,
    );
    expect(container.firstElementChild).toHaveClass(
      "accordion-s",
      "lg:accordion-m",
    );
  });
});
