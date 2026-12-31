import SiteError from "../../app/components/sections/SiteError";

export default {
  title: "Components/Sections/SiteError",
  component: SiteError,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "What every page shows when it could not load: one alert, another try, and a way home.",
      },
    },
  },
  argTypes: {
    onRetry: { action: "retry" },
  },
};

export const Default = {
  args: {},
};
