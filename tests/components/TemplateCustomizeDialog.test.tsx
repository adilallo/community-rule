import { describe, expect, it } from "vitest";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders as render, screen } from "../utils/test-utils";
import { TemplateCustomizeDialog } from "../../app/(app)/create/components/TemplateCustomizeDialog";

describe("TemplateCustomizeDialog", () => {
  it("uses the same blurred yellow backdrop as other create-flow Create modals", () => {
    render(
      <TemplateCustomizeDialog
        isOpen
        templateTitle="Consensus"
        valuesCount={3}
        cardsCount={10}
        initialTitle=""
        initialDescription=""
        initialLocation=""
        onClose={() => undefined}
        onContinue={() => undefined}
      />,
    );

    expect(document.querySelector(".backdrop-blur-md")).toBeInTheDocument();
  });

  it("does not repeat name, logo, description, or place already answered", () => {
    render(
      <TemplateCustomizeDialog
        isOpen
        templateTitle="Consensus"
        valuesCount={3}
        cardsCount={10}
        initialTitle="Juniper Street"
        initialDescription="We share meals"
        initialLocation="Boulder"
        hideName
        hideLogo
        hideDescription
        hideLocation
        onClose={() => undefined}
        onContinue={() => undefined}
      />,
    );

    expect(screen.queryByLabelText(/name/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Add a logo")).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText(/what does your community do/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText(/where is your community based/i),
    ).not.toBeInTheDocument();
  });
});
