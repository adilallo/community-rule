import { describe, it, expect } from "vitest";
import {
  renderWithProviders as render,
  screen,
  fireEvent,
  dispatchBeforeUnload,
} from "../utils/test-utils";
import "@testing-library/jest-dom/vitest";
import CustomMethodCardWizard from "../../app/(app)/create/components/CustomMethodCardWizard";

describe("CustomMethodCardWizard — tab close guard", () => {
  it("does not block unload when the wizard is open but unchanged", async () => {
    render(
      <CustomMethodCardWizard
        isOpen
        onClose={() => {
          /* noop */
        }}
        onFinalize={() => {
          /* noop */
        }}
        onKeep={() => {
          /* noop */
        }}
      />,
    );
    await screen.findByRole("textbox");
    expect(dispatchBeforeUnload()).toBe(false);
  });

  it("blocks unload after the user types a policy name", async () => {
    render(
      <CustomMethodCardWizard
        isOpen
        onClose={() => {
          /* noop */
        }}
        onFinalize={() => {
          /* noop */
        }}
        onKeep={() => {
          /* noop */
        }}
      />,
    );
    const name = await screen.findByRole("textbox");
    fireEvent.change(name, { target: { value: "Garden hours" } });
    expect(dispatchBeforeUnload()).toBe(true);
  });
});
