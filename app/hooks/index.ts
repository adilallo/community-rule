/**
 * Custom hooks for reusable component logic
 *
 * This module exports all custom hooks used throughout the application.
 * Hooks encapsulate complex logic and state management that can be reused
 * across multiple components.
 */

export { useClickOutside } from "./useClickOutside";
export { useAnalytics } from "./useAnalytics";
export { useComponentId } from "./useComponentId";
export { useFormField } from "./useFormField";
export { usePointerFocus } from "./usePointerFocus";
export { useAutoGrow } from "./useAutoGrow";
export { useSchemaData } from "./useSchemaData";
export { useMediaQuery,
  useIsDesktop,
  BREAKPOINTS,
} from "./useMediaQuery";
export { useCreateRuleLink } from "./useCreateRuleLink";
export { useAskBeforeClosing } from "./useAskBeforeClosing";
export { useAsyncConfirm } from "./useAsyncConfirm";
export type { AsyncConfirmOptions } from "./useAsyncConfirm";
export { useLogoUpload } from "./useLogoUpload";
export type { LogoUpload, LogoUploadStatus, UploadedLogo } from "./useLogoUpload";
export { useResendWait } from "./useResendWait";
export { useBeforeUnloadGuard } from "./useBeforeUnloadGuard";
export { useCurrentSection } from "./useCurrentSection";
export { useStayOnBackspace } from "./useStayOnBackspace";
export { useVisualViewportHeight } from "./useVisualViewportHeight";
export { useAfterMotion } from "./useAfterMotion";
export { useWorking } from "./useWorking";
export { useHasLeft } from "./useHasLeft";
export type {
  SchemaOrganization,
  SchemaWebSite,
  SchemaHowTo,
  SchemaArticle,
  SchemaBreadcrumbList,
} from "./useSchemaData";
