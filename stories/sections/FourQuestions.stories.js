import FourQuestions from "../../app/components/sections/FourQuestions";

export default {
  title: "Components/Sections/FourQuestions",
  component: FourQuestions,
  parameters: {
    layout: "fullscreen",
    backgrounds: { default: "dark" },
  },
};

export const Default = {};

/** As on Press. */
export const WithoutFigures = { args: { hasStats: false } };
