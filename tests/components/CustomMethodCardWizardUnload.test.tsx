import { describe, it, expect } from "vitest";
import {
  renderWithProviders as render,
  screen,
  fireEvent,
  dispatchBeforeUnload,
} from "../utils/test-utils";
import "@testing-library/jest-dom/vitest";
import CustomMethodCardWizard from "../../app/(app)/create/components/CustomMethodCardWizard";

describe("CustomMethodCardWizard — Enter in the name", () => {
  it("goes to the next step once there is a name, with the focus on its title", async () => {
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
    const heading = screen.getByRole("heading").textContent ?? "";
    name.focus();
    fireEvent.keyDown(name, { key: "Enter" });
    expect(screen.getByRole("heading")).toHaveTextContent(heading);

    fireEvent.change(name, { target: { value: "Garden hours" } });
    fireEvent.keyDown(name, { key: "Enter", isComposing: true });
    expect(screen.getByRole("heading")).toHaveTextContent(heading);

    fireEvent.keyDown(name, { key: "Enter" });
    expect(screen.getByRole("heading")).not.toHaveTextContent(heading);
    expect(screen.getByRole("heading")).toHaveFocus();
  });
});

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
