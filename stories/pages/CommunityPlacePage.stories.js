import React from "react";
import { expect, userEvent, within } from "storybook/test";
import { CommunityPlaceScreen } from "../../app/(app)/create/screens/text/CommunityPlaceScreen";
import {
  BOULDER_COLORADO,
  searchMadeUpPlaces,
} from "../../tests/fixtures/places";

const offline = () => Promise.reject(new Error("offline"));

export default {
  title: "Pages/Create Flow/Community place",
  component: CommunityPlaceScreen,
  parameters: { layout: "fullscreen" },
  args: {
    answer: { words: "", picked: null },
    searchPlaces: searchMadeUpPlaces,
    fromCard: false,
  },
  argTypes: {
    fromCard: { control: "boolean" },
    onAnswerChange: { action: "answer" },
  },
  render: function Page({ answer: first, onAnswerChange, ...args }) {
    const [answer, setAnswer] = React.useState(first);
    return (
      <div className="flex h-dvh justify-center">
        <CommunityPlaceScreen
          {...args}
          answer={answer}
          onAnswerChange={(next) => {
            setAnswer(next);
            onAnswerChange?.(next);
          }}
        />
      </div>
    );
  },
};

const typing = (words) => async (context) => {
  const canvas = within(context.canvasElement);
  await userEvent.type(canvas.getByRole("textbox"), words);
  return canvas;
};

export const Default = {};

export const Typing = {
  play: async (context) => {
    const canvas = await typing("Bou")(context);
    await expect(
      await canvas.findByRole("button", { name: "Boulder, Montana" }),
    ).toBeVisible();
  },
};

export const Picked = {
  args: {
    answer: { words: BOULDER_COLORADO.label, picked: BOULDER_COLORADO },
  },
};

export const NotOnTheList = {
  play: async (context) => {
    const canvas = await typing("Front Range")(context);
    await expect(
      await canvas.findByRole("button", { name: "Keep Front Range" }),
    ).toBeVisible();
  },
};

/** Also how a place from an older draft comes back. */
export const OwnWordsKept = {
  args: { answer: { words: "Front Range", picked: "own" } },
};

export const SearchFailed = {
  args: { searchPlaces: offline },
  play: typing("Boulder"),
};
