/**
 * Step → screen component map. Keeps {@link CreateFlowScreenView}
 * thin; pair with {@link CREATE_FLOW_SCREEN_REGISTRY} metadata in tests/docs so
 * new steps do not drift.
 *
 * First-stage screens are statically imported so name → kind has no blank
 * gap. Later wizard screens stay lazy-loaded.
 */

import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import type { CreateFlowStep } from "../types";
import { InformationalScreen } from "./informational/InformationalScreen";
import { CreateFlowTextFieldScreen } from "./text/CreateFlowTextFieldScreen";
import { CommunitySizeSelectScreen } from "./select/CommunitySizeSelectScreen";
import { SetupQuestionsScreen } from "./select/SetupQuestionsScreen";
import { CommunityStructureSelectScreen } from "./select/CommunityStructureSelectScreen";
import { CommunityReviewScreen } from "./review/CommunityReviewScreen";

const loadingPlaceholder = () => (
  <div
    className="h-10 w-full max-w-[640px] rounded-[var(--radius-200)] bg-[var(--color-surface-default-secondary)]"
    aria-busy
    aria-live="polite"
  />
);
const CoreValuesSelectScreen = dynamic(
  () =>
    import("./select/CoreValuesSelectScreen").then((m) => ({
      default: m.CoreValuesSelectScreen,
    })),
  { loading: loadingPlaceholder },
);
const ConfirmStakeholdersScreen = dynamic(
  () =>
    import("./select/ConfirmStakeholdersScreen").then((m) => ({
      default: m.ConfirmStakeholdersScreen,
    })),
  { loading: loadingPlaceholder },
);
const CommunityUploadScreen = dynamic(
  () =>
    import("./upload/CommunityUploadScreen").then((m) => ({
      default: m.CommunityUploadScreen,
    })),
  { loading: loadingPlaceholder },
);
const FinalReviewScreen = dynamic(
  () =>
    import("./review/FinalReviewScreen").then((m) => ({
      default: m.FinalReviewScreen,
    })),
  { loading: loadingPlaceholder },
);
const CommunicationMethodsScreen = dynamic(
  () =>
    import("./card/CommunicationMethodsScreen").then((m) => ({
      default: m.CommunicationMethodsScreen,
    })),
  { loading: loadingPlaceholder },
);
const MembershipMethodsScreen = dynamic(
  () =>
    import("./card/MembershipMethodsScreen").then((m) => ({
      default: m.MembershipMethodsScreen,
    })),
  { loading: loadingPlaceholder },
);
const ConflictManagementScreen = dynamic(
  () =>
    import("./card/ConflictManagementScreen").then((m) => ({
      default: m.ConflictManagementScreen,
    })),
  { loading: loadingPlaceholder },
);
const DecisionApproachesScreen = dynamic(
  () =>
    import("./right-rail/DecisionApproachesScreen").then((m) => ({
      default: m.DecisionApproachesScreen,
    })),
  { loading: loadingPlaceholder },
);
const CompletedScreen = dynamic(
  () =>
    import("./completed/CompletedScreen").then((m) => ({
      default: m.CompletedScreen,
    })),
  { loading: loadingPlaceholder },
);

export function renderCreateFlowScreen(screenId: CreateFlowStep): ReactNode {
  switch (screenId) {
    case "informational":
      return <InformationalScreen />;
    case "community-name":
      return (
        <CreateFlowTextFieldScreen
          messageNamespace="create.community.communityName"
          stateField="title"
          maxLength={48}
          required
          autoFocus
        />
      );
    case "community-structure":
      return <CommunityStructureSelectScreen />;
    case "community-context":
      return (
        <CreateFlowTextFieldScreen
          messageNamespace="create.community.communityContext"
          stateField="communityContext"
          maxLength={200}
          mainAlign="center"
          multiline
          locationField
          autoFocus
        />
      );
    case "community-size":
      return <CommunitySizeSelectScreen />;
    case "setup-questions":
      return <SetupQuestionsScreen />;
    case "community-upload":
      return <CommunityUploadScreen />;
    case "community-save":
      return (
        <CreateFlowTextFieldScreen
          messageNamespace="create.community.communitySave"
          stateField="communitySaveEmail"
          maxLength={254}
          mainAlign="center"
          inputType="email"
          showCharacterCount={false}
          headerJustification="centered"
          autoFocus
        />
      );
    case "review":
      return <CommunityReviewScreen />;
    case "core-values":
      return <CoreValuesSelectScreen />;
    case "communication-methods":
      return <CommunicationMethodsScreen />;
    case "membership-methods":
      return <MembershipMethodsScreen />;
    case "decision-approaches":
      return <DecisionApproachesScreen />;
    case "conflict-management":
      return <ConflictManagementScreen />;
    case "confirm-stakeholders":
      return <ConfirmStakeholdersScreen />;
    case "final-review":
      return <FinalReviewScreen />;
    case "edit-rule":
      return <FinalReviewScreen variant="editPublished" />;
    case "completed":
      return <CompletedScreen />;
    default: {
      const _exhaustive: never = screenId;
      return _exhaustive;
    }
  }
}
