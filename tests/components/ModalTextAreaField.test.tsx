import React, { useState } from "react";
import { describe, it, expect, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import ModalTextAreaField from "../../app/(app)/create/components/ModalTextAreaField";
import { componentTestSuite } from "../utils/componentTestSuite";
import { renderWithProviders } from "../utils/test-utils";
import { isEarlierValueText } from "../../lib/create/earlierLibraryWords";
import { SAVED_CORE_VALUES } from "../../lib/create/savedCoreValues";
import draftField from "../../messages/en/create/draftField.json";
import earlier from "../fixtures/earlierLibraryWords.json";

type ModalTextAreaFieldProps = React.ComponentProps<typeof ModalTextAreaField>;

componentTestSuite<ModalTextAreaFieldProps>({
  component: ModalTextAreaField,
  name: "ModalTextAreaField",
  props: {
    label: "Description",
    value: "",
    onChange: () => {},
  } as ModalTextAreaFieldProps,
  requiredProps: ["label"],
  optionalProps: {
    placeholder: "What does this cover?",
  },
  primaryRole: "textbox",
  testCases: {
    renders: true,
    accessibility: true,
    keyboardNavigation: false,
    disabledState: true,
    errorState: false,
  },
  states: {
    disabledProps: { disabled: true },
  },
});

describe("ModalTextAreaField behavior", () => {
  it("renders the label and a textbox wired together", () => {
    renderWithProviders(
      <ModalTextAreaField
        label="Core principle"
        value=""
        onChange={() => {}}
      />,
    );

    expect(screen.getByText("Core principle")).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: /Core principle/i }),
    ).toBeInTheDocument();
  });

  it("calls onChange with the new value string (not the event)", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithProviders(
      <ModalTextAreaField label="Notes" value="" onChange={onChange} />,
    );

    const textbox = screen.getByRole("textbox", { name: /Notes/i });
    await user.type(textbox, "A");

    expect(onChange).toHaveBeenCalledWith("A");
  });

  it("forwards placeholder and current value", () => {
    renderWithProviders(
      <ModalTextAreaField
        label="Notes"
        value="hello"
        onChange={() => {}}
        placeholder="Type here"
      />,
    );

    const textbox = screen.getByRole("textbox", { name: /Notes/i });
    expect(textbox).toHaveValue("hello");
    expect(textbox).toHaveAttribute("placeholder", "Type here");
  });

  it("disables the textarea when disabled is true", () => {
    renderWithProviders(
      <ModalTextAreaField
        label="Notes"
        value=""
        onChange={() => {}}
        disabled
      />,
    );

    expect(screen.getByRole("textbox", { name: /Notes/i })).toBeDisabled();
  });

  it("keeps read-only text focusable and offers no draft", () => {
    renderWithProviders(
      <ModalTextAreaField
        label="Notes"
        value=""
        onChange={() => {}}
        readOnly
        generateDraftText="Catalog first draft"
        generateDraftLabel="Generate draft"
      />,
    );

    const textbox = screen.getByRole("textbox", { name: /Notes/i });
    expect(textbox).toHaveAttribute("readonly");
    expect(textbox).toBeEnabled();
    expect(
      screen.queryByRole("button", { name: "Generate draft" }),
    ).not.toBeInTheDocument();
  });

  it("does not render a section help icon by default", () => {
    renderWithProviders(
      <ModalTextAreaField
        label="Core principle"
        value=""
        onChange={() => {}}
      />,
    );

    expect(screen.queryByRole("img", { name: "Help" })).not.toBeInTheDocument();
  });

  it("renders a section help icon when hasHelpIcon is true", () => {
    renderWithProviders(
      <ModalTextAreaField
        label="Core principle"
        hasHelpIcon
        value=""
        onChange={() => {}}
      />,
    );

    expect(screen.getByRole("img", { name: "Help" })).toBeInTheDocument();
  });

  it("starts empty and Generate draft inserts the provided catalog copy", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithProviders(
      <ModalTextAreaField
        label="Core principle"
        value=""
        onChange={onChange}
        generateDraftText="Catalog first draft"
        generateDraftLabel="Generate draft"
        generateDraftHint="Get a first draft for this section"
      />,
    );

    expect(
      screen.getByRole("textbox", { name: /Core principle/i }),
    ).toHaveValue("");
    expect(
      screen.getByText("Get a first draft for this section"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Generate draft" }));
    expect(onChange).toHaveBeenCalledWith("Catalog first draft");
  });

  it("inserts the draft the way typing does, over what the box held", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const replaced: string[] = [];
    // jsdom has no execCommand; the browser's own Undo is tested in Playwright.
    document.execCommand = vi.fn((_command, _ui, text) => {
      const field = document.activeElement as HTMLTextAreaElement;
      replaced.push(
        field.value.slice(field.selectionStart, field.selectionEnd),
      );
      fireEvent.change(field, { target: { value: text } });
      return true;
    });
    try {
      renderWithProviders(
        <ModalTextAreaField
          label="Core principle"
          value="  "
          onChange={onChange}
          generateDraftText="Catalog first draft"
          generateDraftLabel="Generate draft"
        />,
      );
      await user.click(screen.getByRole("button", { name: "Generate draft" }));
    } finally {
      Reflect.deleteProperty(document, "execCommand");
    }
    expect(replaced).toEqual(["  "]);
    expect(onChange).toHaveBeenCalledExactlyOnceWith("Catalog first draft");
  });

  it("hides Generate draft on a filled field and shows the filled hint", () => {
    renderWithProviders(
      <ModalTextAreaField
        label="Core principle"
        value="Community words"
        onChange={() => {}}
        generateDraftText="Catalog first draft"
        generateDraftLabel="Generate draft"
        generateDraftHint="See our first draft for this value"
        filledHint="These are your community's words. Change anything that does not fit."
      />,
    );

    expect(
      screen.queryByRole("button", { name: "Generate draft" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(
        "These are your community's words. Change anything that does not fit.",
      ),
    ).toBeInTheDocument();
  });

  it("hides Generate draft when there is no catalog copy", () => {
    renderWithProviders(
      <ModalTextAreaField
        label="Core principle"
        value=""
        onChange={() => {}}
        generateDraftText=""
        generateDraftLabel="Generate draft"
      />,
    );

    expect(
      screen.queryByRole("button", { name: "Generate draft" }),
    ).not.toBeInTheDocument();
  });

  it("caps card parts at 8000 characters with a counter", () => {
    renderWithProviders(
      <ModalTextAreaField
        label="Core principle"
        value={"x".repeat(8000)}
        onChange={() => {}}
      />,
    );
    const field = screen.getByRole("textbox", { name: /Core principle/i });
    expect(field).toHaveAttribute("maxLength", "8000");
    expect(screen.getByText("8000/8000")).toBeInTheDocument();
  });

  it("describes the field with its hint and its count", () => {
    const { rerender } = renderWithProviders(
      <ModalTextAreaField
        label="Notes"
        value=""
        onChange={() => {}}
        generateDraftText="Catalog first draft"
        generateDraftLabel="Generate draft"
        generateDraftHint="Start from an example"
        filledHint="Change anything that does not fit"
        maxLength={100}
      />,
    );
    const textbox = screen.getByRole("textbox", { name: /Notes/i });
    expect(textbox).toHaveAccessibleDescription("Start from an example 0/100");

    rerender(
      <ModalTextAreaField
        label="Notes"
        value="hello"
        onChange={() => {}}
        generateDraftText="Catalog first draft"
        generateDraftLabel="Generate draft"
        generateDraftHint="Start from an example"
        filledHint="Change anything that does not fit"
        maxLength={100}
      />,
    );
    expect(textbox).toHaveAccessibleDescription(
      "Change anything that does not fit 5/100",
    );
  });

  it("shows a writer note beside the field and keeps it out of the draft", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithProviders(
      <ModalTextAreaField
        label="Core principle"
        value=""
        onChange={onChange}
        generateDraftText="We keep few records."
        generateDraftLabel="Generate draft"
        writerNote="Change this if you keep no records."
      />,
    );

    expect(
      screen.getByText("Change this if you keep no records."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Generate draft" }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith("We keep few records.");
  });

  it("describes the field with the writer note and the count, before and after Generate draft", async () => {
    const user = userEvent.setup();
    const Harness = () => {
      const [value, setValue] = useState("");
      return (
        <ModalTextAreaField
          label="Core principle"
          value={value}
          onChange={setValue}
          generateDraftText="We keep few records."
          generateDraftLabel="Generate draft"
          filledHint="These are your community's words."
          writerNote="Change this if you keep no records."
        />
      );
    };
    renderWithProviders(<Harness />);

    const field = screen.getByRole("textbox", { name: /Core principle/i });
    expect(field).toHaveAccessibleDescription(
      /Change this if you keep no records\./,
    );
    expect(field).toHaveAccessibleDescription(/0\/8000/);

    await user.click(screen.getByRole("button", { name: "Generate draft" }));
    expect(field).toHaveValue("We keep few records.");
    expect(field).toHaveAccessibleDescription(
      /Change this if you keep no records\./,
    );
    expect(field).toHaveAccessibleDescription(/20\/8000/);
  });

  it("calls each value's text a first draft, as it is now and as it was", () => {
    const meaningNow = new Map(
      SAVED_CORE_VALUES.map(({ id, meaning }) => [id, meaning]),
    );
    const saved = Object.entries(earlier.valueMeanings);
    expect(saved).toHaveLength(72);
    for (const [id, meaningBefore] of saved) {
      for (const value of [meaningNow.get(id) ?? "", meaningBefore]) {
        const { unmount } = renderWithProviders(
          <ModalTextAreaField
            label="Meaning"
            value={value}
            onChange={() => {}}
            generateDraftText={meaningNow.get(id)}
            isEarlierDraftText={(text) =>
              isEarlierValueText(id, "meaning", text)
            }
            filledHint="These are your community's words."
            draftedHint="A first draft."
            showCount={false}
          />,
        );
        expect(
          screen.getByRole("textbox", { name: "Meaning" }),
          id,
        ).toHaveAccessibleDescription("A first draft.");
        unmount();
      }
    }
  });

  it("describes a field without a writer note with the count alone", () => {
    renderWithProviders(
      <ModalTextAreaField label="Notes" value="abc" onChange={() => {}} />,
    );
    expect(
      screen.getByRole("textbox", { name: /Notes/i }),
    ).toHaveAccessibleDescription("3/8000");
  });

  it("keeps the limit when the count is off", () => {
    const onChange = vi.fn();
    renderWithProviders(
      <ModalTextAreaField
        label="Notes"
        value="abc"
        onChange={onChange}
        maxLength={5}
        showCount={false}
      />,
    );
    const field = screen.getByRole("textbox", { name: /Notes/i });
    expect(screen.queryByText("3/5")).not.toBeInTheDocument();
    expect(field).not.toHaveAccessibleDescription();
    fireEvent.change(field, { target: { value: "abcdefgh" } });
    expect(onChange).toHaveBeenCalledWith("abcde");
  });

  describe("when text runs past the end", () => {
    const Box = ({ start, ...rest }: { start: string; maxLength?: number }) => {
      const [value, setValue] = useState(start);
      return (
        <ModalTextAreaField
          label="Notes"
          value={value}
          onChange={setValue}
          filledHint={draftField.communityWords}
          showCount={false}
          {...rest}
        />
      );
    };
    const field = () => screen.getByRole("textbox", { name: "Notes" });
    const line = () => screen.getByRole("status");

    it("says so after a paste, in place of the hint, until there is room again", async () => {
      const user = userEvent.setup();
      renderWithProviders(<Box start={"x".repeat(7995)} />);
      expect(line()).toBeEmptyDOMElement();
      await user.click(field());
      await user.paste("ten letters");
      expect(field()).toHaveValue(`${"x".repeat(7995)}ten l`);
      expect(line()).toHaveTextContent(draftField.endLeftOut);
      expect(
        screen.queryByText(draftField.communityWords),
      ).not.toBeInTheDocument();

      await user.keyboard("{Backspace}");
      expect(line()).toBeEmptyDOMElement();
      expect(field()).toHaveAccessibleDescription(draftField.communityWords);
    });

    it("says so for a letter typed into a full box, not for the last one that fits", async () => {
      const user = userEvent.setup();
      renderWithProviders(<Box start={"x".repeat(7999)} />);
      // jsdom has no TextEvent, so React reads the letter from the key press,
      // and user-event leaves its code out.
      const typeLetter = async (letter: string) => {
        fireEvent.keyPress(field(), { which: letter.charCodeAt(0) });
        await user.keyboard(letter);
      };
      await user.click(field());
      await typeLetter("y");
      expect(line()).toBeEmptyDOMElement();
      await typeLetter("z");
      expect(line()).toHaveTextContent(draftField.endLeftOut);
    });

    it.each([
      ["brings the line into view for someone at the end", 7995, 1],
      ["keeps the place of someone who pastes in the middle", 5, 0],
    ])("%s", async (_name, caret, times) => {
      const user = userEvent.setup();
      renderWithProviders(<Box start={"x".repeat(7995)} />);
      const scrollIntoView = vi.fn();
      line().scrollIntoView = scrollIntoView;
      await user.click(field());
      (field() as HTMLTextAreaElement).setSelectionRange(caret, caret);
      await user.paste("ten letters");
      expect(line()).toHaveTextContent(draftField.endLeftOut);
      expect(scrollIntoView).toHaveBeenCalledTimes(times);
    });

    it("stays quiet in a box that holds less than a section", async () => {
      const user = userEvent.setup();
      renderWithProviders(<Box start="abc" maxLength={5} />);
      await user.click(field());
      await user.paste("defgh");
      expect(field()).toHaveValue("abcde");
      expect(line()).toBeEmptyDOMElement();
    });
  });
});
