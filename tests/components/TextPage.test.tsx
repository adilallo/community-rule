import { useLayoutEffect } from "react";
import { describe, it, expect } from "vitest";
import { fireEvent } from "@testing-library/react";
import {
  renderWithProviders as render,
  screen,
} from "../utils/test-utils";
import "@testing-library/jest-dom/vitest";
import { CreateFlowTextFieldScreen } from "../../app/(app)/create/screens/text/CreateFlowTextFieldScreen";
import { useCreateFlow } from "../../app/(app)/create/context/CreateFlowContext";
import { CREATE_FLOW_COMMUNITY_SAVE_FORM_ID } from "../../app/(app)/create/utils/createFlowPaths";
import { buildAppliedTemplateCreateFlowState } from "../../lib/create/applyTemplatePrefill";

describe("CreateFlowTextFieldScreen (community name)", () => {
  it("renders main heading", () => {
    render(
      <CreateFlowTextFieldScreen
        messageNamespace="create.community.communityName"
        stateField="title"
        maxLength={48}
        required
      />,
    );
    expect(
      screen.getByRole("heading", {
        name: "What is your community called?",
      }),
    ).toBeInTheDocument();
  });

  it("renders description and a labelled text field", () => {
    render(
      <CreateFlowTextFieldScreen
        messageNamespace="create.community.communityName"
        stateField="title"
        maxLength={48}
        required
      />,
    );
    expect(
      screen.getByText("Use the name your members know. You can change this later."),
    ).toBeInTheDocument();
    const input = screen.getByRole("textbox", { name: "Community name" });
    expect(input).toBeInTheDocument();
    expect(input).toHaveAttribute("placeholder", "Enter community name");
    expect(input).toBeRequired();
  });
});

describe("CreateFlowTextFieldScreen (community description)", () => {
  it("uses a textarea and treats the field as optional", () => {
    render(
      <CreateFlowTextFieldScreen
        messageNamespace="create.community.communityContext"
        stateField="communityContext"
        locationField
        maxLength={200}
        multiline
      />,
    );
    expect(
      screen.getByText(
        "For example, we cook every Sunday and share the meals with our neighbors.",
      ),
    ).toBeInTheDocument();
    const field = screen.getByRole("textbox", {
      name: "Community description",
    });
    expect(field.tagName).toBe("TEXTAREA");
    expect(field).not.toBeRequired();
    const location = screen.getByRole("textbox", {
      name: "Where is your community based?",
    });
    expect(location).toHaveAttribute("placeholder", "City or region");
    expect(location).not.toBeRequired();
    expect(
      screen.getByText("Optional. A city or region is enough."),
    ).toBeInTheDocument();
    expect(field).toHaveAttribute("maxLength", "200");
    expect(location).toHaveAttribute("maxLength", "200");
    const locationHintId = location.getAttribute("aria-describedby");
    expect(locationHintId).toBeTruthy();
    expect(document.getElementById(locationHintId!)).toHaveTextContent(
      "Optional. A city or region is enough.",
    );
    const countId = field.getAttribute("aria-describedby");
    expect(countId).toBeTruthy();
    expect(document.getElementById(countId!)).toHaveTextContent("0/200");
  });

  it("keeps every typed character and counts the stored length", () => {
    render(
      <CreateFlowTextFieldScreen
        messageNamespace="create.community.communityContext"
        stateField="communityContext"
        locationField
        maxLength={200}
        multiline
      />,
    );
    const field = screen.getByRole("textbox", {
      name: "Community description",
    }) as HTMLTextAreaElement;
    const typed =
      "We cook and share free meals with neighbors every Sunday and we keep a roster.";
    fireEvent.focus(field);
    fireEvent.change(field, { target: { value: typed } });
    expect(field.value).toBe(typed);
    expect(field.value.length).toBe(typed.length);
    expect(screen.getByText(`${typed.length}/200`)).toBeInTheDocument();
  });

  it("clears the old draft description after a template replace", () => {
    function ReplaceDraftDescription() {
      const { replaceState } = useCreateFlow();
      useLayoutEffect(() => {
        replaceState({
          title: "Old draft",
          communityContext: "Old description from the saved draft.",
        });
      }, [replaceState]);
      return (
        <>
          <button
            type="button"
            onClick={() =>
              replaceState(
                buildAppliedTemplateCreateFlowState({
                  slug: "mutual-aid-mondays",
                  body: {
                    sections: [
                      {
                        categoryName: "Communication",
                        entries: [{ title: "Signal" }],
                      },
                    ],
                  },
                  mode: "useWithoutChanges",
                }),
              )
            }
          >
            apply template
          </button>
          <CreateFlowTextFieldScreen
            messageNamespace="create.community.communityContext"
            stateField="communityContext"
            locationField
            maxLength={200}
            multiline
          />
        </>
      );
    }

    render(<ReplaceDraftDescription />);
    expect(
      screen.getByRole("textbox", { name: "Community description" }),
    ).toHaveValue("Old description from the saved draft.");

    fireEvent.click(screen.getByRole("button", { name: "apply template" }));

    expect(
      screen.getByRole("textbox", { name: "Community description" }),
    ).toHaveValue("");
  });
});

describe("CreateFlowTextFieldScreen (save progress email)", () => {
  it("uses a labelled email field with native email attributes", () => {
    render(
      <CreateFlowTextFieldScreen
        messageNamespace="create.community.communitySave"
        stateField="communitySaveEmail"
        maxLength={254}
        inputType="email"
        showCharacterCount={false}
      />,
    );
    const input = screen.getByRole("textbox", { name: "Email address" });
    expect(input).toHaveAttribute("type", "email");
    expect(input).toHaveAttribute("autocomplete", "email");
    expect(input).toHaveAttribute("inputmode", "email");
    expect(input).toHaveAttribute("name", "email");
    expect(input).toHaveAttribute("form", CREATE_FLOW_COMMUNITY_SAVE_FORM_ID);
    expect(input).toBeRequired();
    const hintId = input.getAttribute("aria-describedby");
    expect(hintId).toBeTruthy();
    expect(document.getElementById(hintId!)).toHaveTextContent(
      "This is optional. You can finish your Rule without an email",
    );
  });
});
