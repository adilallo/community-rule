import "../app/globals.css";
import "./fonts.css";
import { MINIMAL_VIEWPORTS } from "storybook/viewport";
import { AuthModalProvider } from "../app/contexts/AuthModalContext";
import { EnabledPagesProvider } from "../app/contexts/EnabledPagesContext";
import { MessagesProvider } from "../app/contexts/MessagesContext";
import { CreateFlowProvider } from "../app/(app)/create/context/CreateFlowContext";
import { clearCreateFlowPersistedDrafts } from "../app/(app)/create/utils/clearCreateFlowPersistedDrafts";
import messages from "../messages/en/index";

const ALL_PAGES_ON = { privacy: true, terms: true, kit: true, press: true };

/** Figma / Tailwind breakpoints from `app/tailwind.css`. */
const dsViewports = {
  sm: {
    name: "sm 430",
    styles: { width: "430px", height: "932px" },
  },
  md: {
    name: "md 640",
    styles: { width: "640px", height: "1024px" },
  },
  lg: {
    name: "lg 1024",
    styles: { width: "1024px", height: "768px" },
  },
  xl: {
    name: "xl 1440",
    styles: { width: "1440px", height: "900px" },
  },
  // Aliases used by existing page stories
  mobile1: {
    name: "sm 430",
    styles: { width: "430px", height: "932px" },
  },
  desktop: {
    name: "xl 1440",
    styles: { width: "1440px", height: "900px" },
  },
};

/** @type { import('@storybook/react').Preview } */
const preview = {
  tags: ["autodocs"],
  parameters: {
    // Without this, components that call next/navigation hooks fail to render.
    nextjs: { appDirectory: true },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    backgrounds: {
      options: {
        dark: { name: "Dark", value: "#000000" },
        light: { name: "Light", value: "#ffffff" },
      },
    },
    viewport: {
      options: {
        ...MINIMAL_VIEWPORTS,
        ...dsViewports,
      },
    },
  },
  initialGlobals: {
    backgrounds: { value: "dark" },
  },
  // The provider below keeps its draft in this browser, which would carry what
  // one story picked over to the next.
  beforeEach: () => clearCreateFlowPersistedDrafts(),
  decorators: [
    (Story) => (
      <MessagesProvider messages={messages}>
        <EnabledPagesProvider pages={ALL_PAGES_ON}>
          <AuthModalProvider>
            <CreateFlowProvider enableLocalDraftMirroring>
              <div className="font-inter">
                <Story />
              </div>
            </CreateFlowProvider>
          </AuthModalProvider>
        </EnabledPagesProvider>
      </MessagesProvider>
    ),
  ],
};

export default preview;
