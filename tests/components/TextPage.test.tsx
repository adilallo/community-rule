import { useLayoutEffect, type ReactElement } from "react";
import { describe, it, expect } from "vitest";
import { act, fireEvent } from "@testing-library/react";
import {
  renderWithProviders as render,
  screen,
} from "../utils/test-utils";
import "@testing-library/jest-dom/vitest";
import { CreateFlowScreenView } from "../../app/(app)/create/screens/CreateFlowScreenView";
import { CreateFlowTextFieldScreen } from "../../app/(app)/create/screens/text/CreateFlowTextFieldScreen";
import { useCreateFlow } from "../../app/(app)/create/context/CreateFlowContext";
import {
  CreateFlowContinueAttemptProvider,
  useCreateFlowContinueAttempt,
} from "../../app/(app)/create/context/CreateFlowContinueAttemptContext";
import { CREATE_FLOW_COMMUNITY_SAVE_FORM_ID } from "../../app/(app)/create/utils/createFlowPaths";
import { buildAppliedTemplateCreateFlowState } from "../../lib/create/applyTemplatePrefill";
import messages from "../../messages/en/index";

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

describe("the name step", () => {
  function PressContinue() {
    const { markAttempted } = useCreateFlowContinueAttempt();
    return (
      <button type="button" onClick={() => markAttempted()}>
        Continue
      </button>
    );
  }

  it("says where the name shows beside the count, which an error leaves in place", () => {
    render(
      <CreateFlowContinueAttemptProvider>
        <CreateFlowScreenView screenId="community-name" />
        <PressContinue />
      </CreateFlowContinueAttemptProvider>,
    );
    const input = screen.getByRole("textbox", { name: "Community name" });
    expect(input).toHaveAccessibleDescription(
      "This name shows at the top of your Rule. 0/48",
    );
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(input).toHaveAccessibleDescription(
      `${messages.create.community.communityName.errorMessage} 0/48`,
    );
    expect(input).toBeInvalid();
  });

  it("keeps the line under the title at 16 on 24", () => {
    render(<CreateFlowScreenView screenId="community-name" />);
    expect(
      screen
        .getByRole("heading", { level: 1 })
        .closest("[class*='h1+*]:text-medium-paragraph']"),
    ).not.toBeNull();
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

describe("CreateFlowTextFieldScreen (a stored value that arrives late)", () => {
  const nameStep = (
    <CreateFlowTextFieldScreen
      messageNamespace="create.community.communityName"
      stateField="title"
      maxLength={48}
      required
      autoFocus
    />
  );
  const descriptionStep = (
    <CreateFlowTextFieldScreen
      messageNamespace="create.community.communityContext"
      stateField="communityContext"
      maxLength={200}
      multiline
      locationField
      autoFocus
    />
  );
  const fields = [
    { label: "Community name", field: "title", step: nameStep },
    {
      label: "Community description",
      field: "communityContext",
      step: descriptionStep,
    },
    {
      label: "Where is your community based?",
      field: "communityLocation",
      step: descriptionStep,
    },
  ] as const;

  function renderWithLateValue(
    step: ReactElement,
    field: (typeof fields)[number]["field"],
    label: string,
  ) {
    let arrive: (_stored: string) => void = () => {};
    function LateValue() {
      const { updateState, state } = useCreateFlow();
      useLayoutEffect(() => {
        arrive = (stored) => updateState({ [field]: stored });
      });
      return <output data-testid="stored">{JSON.stringify(state[field] ?? null)}</output>;
    }
    render(
      <>
        {step}
        <LateValue />
      </>,
    );
    const input = screen.getByRole("textbox", { name: label }) as
      | HTMLInputElement
      | HTMLTextAreaElement;
    act(() => input.focus());
    expect(input).toHaveFocus();
    return { input, arrive: (stored: string) => act(() => arrive(stored)) };
  }

  it.each(fields)("$label: shows it while focused and untouched", (c) => {
    const { input, arrive } = renderWithLateValue(c.step, c.field, c.label);
    arrive("Orchard Lane");
    expect(input).toHaveValue("Orchard Lane");
  });

  it.each(fields)("$label: keeps what the person typed", (c) => {
    const { input, arrive } = renderWithLateValue(c.step, c.field, c.label);
    fireEvent.change(input, { target: { value: "River" } });
    arrive("Orchard Lane");
    expect(input).toHaveValue("River");
  });

  it.each(fields)("$label: stays empty when typed in and cleared", (c) => {
    const { input, arrive } = renderWithLateValue(c.step, c.field, c.label);
    fireEvent.change(input, { target: { value: "River" } });
    fireEvent.change(input, { target: { value: "" } });
    arrive("Orchard Lane");
    expect(input).toHaveValue("");
  });

  it.each(fields)(
    "$label: keeps the end space and the cursor while typing",
    (c) => {
      const { input, arrive } = renderWithLateValue(c.step, c.field, c.label);
      fireEvent.change(input, { target: { value: "River " } });
      input.setSelectionRange(2, 2);
      arrive("River");
      expect(input).toHaveValue("River ");
      expect(input.selectionStart).toBe(2);
      expect(input.selectionEnd).toBe(2);

      fireEvent.blur(input);
      expect(input).toHaveValue("River");
      expect(screen.getByTestId("stored")).toHaveTextContent('"River"');
    },
  );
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
