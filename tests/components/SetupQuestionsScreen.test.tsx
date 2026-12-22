import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders } from "../utils/test-utils";
import { SetupQuestionsScreen } from "../../app/(app)/create/screens/select/SetupQuestionsScreen";

describe("SetupQuestionsScreen", () => {
  it("links each checkbox subtext with aria-describedby", () => {
    renderWithProviders(<SetupQuestionsScreen />);
    const box = screen.getByRole("checkbox", {
      name: "Some of our members or partners are organizations",
    });
    const describedBy = box.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy!)).toHaveTextContent(
      "Such as crews in a network, organizations in a coalition or businesses in a co-op.",
    );
  });
});
