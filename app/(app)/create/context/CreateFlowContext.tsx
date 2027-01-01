"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  CreateFlowMethodCardFacetSection,
  CreateFlowState,
  CreateFlowContextValue,
  CreateFlowDraftSource,
  CreateFlowStep,
} from "../types";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  CREATE_FLOW_ANONYMOUS_REV_KEY,
  CREATE_FLOW_DRAFT_SEEDED_EVENT,
  CREATE_FLOW_DRAFT_TAB_CONFLICT_EVENT,
  clearAnonymousCreateFlowStorage,
  clearLegacyCreateFlowKeysOnce,
  followMovedDraft,
  isAnotherDraftStored,
  isStoredDraftTakenAway,
  readAnonymousCreateFlowState,
  readAnonymousCreateFlowStateUntracked,
  setStepOfStoredDraft,
  writeAnonymousCreateFlowState,
} from "../utils/anonymousDraftStorage";
import {
  draftCopyNow,
  isDraftAccountAwaited,
} from "../../../../lib/create/draftAccount";
import { createFlowStateHasProgress } from "../../../../lib/create/draftHydrationUtils";
import { isRuleStarted } from "../../../../lib/create/startedRule";
import { countStartedRule } from "../utils/countStartedRule";
import { isAnyAccountDraftUnread } from "../utils/unreadAccountDraft";
import {
  answersVersion,
  createFlowStateHasAnswers,
} from "../../../../lib/create/finishedAnswers";
import { stripCustomRuleSelectionFields } from "../../../../lib/create/stripCustomRuleSelectionFields";
import {
  CORE_VALUE_DETAILS_STORAGE_KEY,
  clearCoreValueDetailsLocalStorage,
  readCoreValueDetailsFromLocalStorage,
  writeCoreValueDetailsToLocalStorage,
} from "../utils/coreValueDetailsLocalStorage";

const CreateFlowContext = createContext<CreateFlowContextValue | null>(null);

function mergeStoredDraftIntoState(
  stored: CreateFlowState,
  prev: CreateFlowState = {},
  storedDetails?: ReturnType<typeof readCoreValueDetailsFromLocalStorage>,
): CreateFlowState {
  const details = storedDetails ?? readCoreValueDetailsFromLocalStorage();
  const detailsEmpty = Object.keys(details).length === 0;
  const merged: CreateFlowState = { ...stored, ...prev };
  if (!detailsEmpty || stored.coreValueDetailsByChipId) {
    merged.coreValueDetailsByChipId = {
      ...details,
      ...(stored.coreValueDetailsByChipId ?? {}),
      ...(prev.coreValueDetailsByChipId ?? {}),
    };
  }
  return merged;
}

/** Both hold the same answers, step and marks. The color may differ. */
function differsOnlyInSurfaceColor(
  a: CreateFlowState,
  b: CreateFlowState,
): boolean {
  return Object.keys({ ...a, ...b }).every(
    (key) => key === "previewSurfaceColor" || Object.is(a[key], b[key]),
  );
}

interface CreateFlowProviderProps {
  children: ReactNode;
  initialStep?: CreateFlowStep | null;
  /**
   * When true (session resolved, guest or signed-in), mirror in-flight draft to
   * `create-flow-anonymous` in localStorage so refresh / dev-restart never wipes
   * progress. When false, in-memory only (e.g. unit tests, pre-session-resolve).
   *
   * Signed-in users additionally get an explicit "Save and exit" that PUTs to
   * the server (`useCreateFlowExit`); the server draft is the cross-device
   * snapshot, localStorage is the on-every-keystroke buffer.
   */
  enableLocalDraftMirroring?: boolean;
}

/**
 * Create flow state. All users mirror in-flight state to localStorage when
 * `enableLocalDraftMirroring` is true; signed-in users layer an explicit
 * server-draft snapshot on top via {@link useCreateFlowExit}.
 */
export function CreateFlowProvider({
  children,
  initialStep = null,
  enableLocalDraftMirroring = false,
}: CreateFlowProviderProps) {
  // Initializer must NOT touch `localStorage`: this provider runs through SSR
  // now (CreateFlowLayoutGate dropped `ssr: false`), and a server `{}` followed
  // by a client read of stored data would be a hydration mismatch. The
  // `mount-once` effect below replays the read on the client.
  const [state, setState] = useState<CreateFlowState>({});
  const [interactionTouched, setInteractionTouched] = useState(false);
  const [draftRead, setDraftRead] = useState(false);
  const [accountDraftWaits, setAccountDraftWaits] = useState(0);
  const [draftSource, setDraftSource] =
    useState<CreateFlowDraftSource>("browser");
  const [accountDraftAttempt, setAccountDraftAttempt] = useState(0);
  const [currentStep] = useState<CreateFlowStep | null>(initialStep);
  const prevPersistRef = useRef(enableLocalDraftMirroring);
  const persistWriteSkipRef = useRef(true);
  /** False until the stored draft has been read; writing before that loses it. */
  const storedDraftReadRef = useRef(false);
  /**
   * Words typed before the stored draft was read; without this the read loses
   * them. Only what a person typed: a step also sets fields itself as it
   * appears, the name from a finished Rule among them, and there the stored
   * draft has to win.
   */
  const typedBeforeReadRef = useRef<Partial<CreateFlowState>>({});
  const coreValueWriteSkipRef = useRef(true);
  const initialHydrateDoneRef = useRef(false);
  /** True after applying a draft from storage so persist does not write it back. */
  const appliedFromStorageRef = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;
  /** What the page held when the storage last held a draft. */
  const lastStoredRef = useRef<CreateFlowState>({});
  /** What this page itself wrote last. */
  const lastWrittenRef = useRef<CreateFlowState | null>(null);

  /**
   * The draft of another tab as this page took it in. Until something else than
   * the color changes, nobody did anything here, and an answer to the other
   * tab's write would be answered again.
   */
  const heardRef = useRef<CreateFlowState | null>(null);
  /** `null` once the page holds value details of its own. */
  const heardDetailsRef = useRef<
    CreateFlowState["coreValueDetailsByChipId"] | null
  >(null);
  const stepForDraftRef = useRef<
    (_draft: CreateFlowState) => CreateFlowState["currentStep"]
  >((draft) => draft.currentStep);
  const setStepForDraft = useCallback<
    CreateFlowContextValue["setStepForDraft"]
  >((stepFor) => {
    stepForDraftRef.current = stepFor;
  }, []);
  const [isDraftRefused, setIsDraftRefused] = useState(false);
  const showStoredDraft = useCallback(
    (draft: CreateFlowState, isFromOtherTab = false) => {
      const shown = isFromOtherTab
        ? { ...draft, currentStep: stepForDraftRef.current(draft) }
        : draft;
      setStepOfStoredDraft(shown.currentStep);
      heardRef.current = isFromOtherTab ? shown : null;
      heardDetailsRef.current = isFromOtherTab
        ? shown.coreValueDetailsByChipId
        : null;
      setIsDraftRefused(false);
      setState(shown);
    },
    [],
  );

  const hasUnsavedEditRef = useRef<() => boolean>(() => false);
  const setUnsavedEditCheck = useCallback((check: () => boolean) => {
    hasUnsavedEditRef.current = check;
  }, []);
  const isBesideRef = useRef(false);
  const [isBesideOtherDraft, setIsBesideOtherDraft] = useState(false);
  const setBeside = useCallback((isBeside: boolean) => {
    isBesideRef.current = isBeside;
    setIsBesideOtherDraft(isBeside);
  }, []);
  /**
   * Another tab's draft may take this page only when that loses no changes to a
   * finished Rule. A draft without an answer never takes it.
   */
  const staysBesideStoredDraft = useCallback(() => {
    if (!isAnotherDraftStored(stateRef.current)) return false;
    const isWorthShowing = createFlowStateHasAnswers(
      readAnonymousCreateFlowStateUntracked(),
    );
    if (isWorthShowing && !hasUnsavedEditRef.current()) return false;
    setBeside(true);
    return true;
  }, [setBeside]);

  useEffect(() => {
    clearLegacyCreateFlowKeysOnce();
  }, []);

  // Replay the previous `useState` initializer on mount (client-only). Keeps
  // SSR + first client render aligned with the empty default while still
  // hydrating any persisted draft / core-value details that existed before
  // the user landed back on a wizard step.
  useEffect(() => {
    if (initialHydrateDoneRef.current) return;
    initialHydrateDoneRef.current = true;
    const base = enableLocalDraftMirroring
      ? readAnonymousCreateFlowState()
      : {};
    // Not before it is known which draft this page shows.
    const storedDetails = isDraftAccountAwaited()
      ? {}
      : readCoreValueDetailsFromLocalStorage();
    const baseEmpty = Object.keys(base).length === 0;
    const detailsEmpty = Object.keys(storedDetails).length === 0;
    if (baseEmpty && detailsEmpty) return;
    setState((prev) => {
      const merged: CreateFlowState = { ...base, ...prev };
      if (!detailsEmpty) {
        merged.coreValueDetailsByChipId = {
          ...storedDetails,
          ...(base.coreValueDetailsByChipId ?? {}),
          ...(prev.coreValueDetailsByChipId ?? {}),
        };
      }
      return merged;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional mount-once
  }, []);

  // Session resolved after initial paint: hydrate from localStorage, merging
  // with anything already in state. We can't bail on `prev` being non-empty:
  // the initializer pre-populates `coreValueDetailsByChipId` from a separate
  // localStorage key, so `prev` is virtually always non-empty here.
  // Merge strategy: `prev` wins for fields the user might have touched between
  // mount and session-resolve; `from` fills in anything else; coreValueDetails
  // is union-merged (prev wins per chip id since it loaded from the dedicated
  // `create-flow-core-value-details` key).
  useEffect(() => {
    if (!enableLocalDraftMirroring) {
      prevPersistRef.current = false;
      return;
    }
    const wasOff = !prevPersistRef.current;
    prevPersistRef.current = true;
    if (!wasOff) return;
    const from = readAnonymousCreateFlowState();
    if (Object.keys(from).length === 0) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate local draft when mirroring turns on
    setState((prev) => {
      const merged: CreateFlowState = { ...from, ...prev };
      const fromDetails = from.coreValueDetailsByChipId;
      const prevDetails = prev.coreValueDetailsByChipId;
      if (fromDetails || prevDetails) {
        merged.coreValueDetailsByChipId = {
          ...(fromDetails ?? {}),
          ...(prevDetails ?? {}),
        };
      }
      return merged;
    });
  }, [enableLocalDraftMirroring]);

  useEffect(() => {
    if (!enableLocalDraftMirroring) {
      // Reset so the next OFF→ON transition skips its first write again.
      persistWriteSkipRef.current = true;
      appliedFromStorageRef.current = false;
      return;
    }
    // A screen that updates state as mirroring turns on clears the skip below,
    // while `state` here is still the one from before the draft was read.
    if (!storedDraftReadRef.current) {
      persistWriteSkipRef.current = false;
      return;
    }
    const stored = readAnonymousCreateFlowStateUntracked();
    if (createFlowStateHasProgress(stored)) lastStoredRef.current = state;
    if (isBesideRef.current) {
      const isOtherStored = state.editingPublishedRuleId?.trim()
        ? isAnotherDraftStored(state)
        : createFlowStateHasProgress(stored);
      if (isOtherStored) return;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the storage changed
      setBeside(false);
    }
    // Skip the very first write that runs on the same render where mirroring
    // turned ON — the hydrate effect (above) is racing to setState the loaded
    // draft, and writing the still-empty pre-hydrate state here would clobber
    // localStorage. The next render (with the hydrated state) will write
    // normally. Without this guard, drafts get wiped during HMR / any
    // auth-session refetch that re-toggles `enableLocalDraftMirroring`.
    if (persistWriteSkipRef.current) {
      persistWriteSkipRef.current = false;
      if (
        !createFlowStateHasProgress(state) &&
        createFlowStateHasProgress(stored)
      ) {
        appliedFromStorageRef.current = true;
        showStoredDraft(mergeStoredDraftIntoState(stored));
      }
      return;
    }
    if (appliedFromStorageRef.current) {
      appliedFromStorageRef.current = false;
      return;
    }
    // Shown again (hidden tree / effects remounted) with empty in-memory
    // state while storage still holds the draft Continue just seeded.
    if (
      !createFlowStateHasProgress(state) &&
      createFlowStateHasProgress(stored)
    ) {
      appliedFromStorageRef.current = true;
      const shown = readAnonymousCreateFlowState();
      showStoredDraft(mergeStoredDraftIntoState(shown));
      return;
    }
    // Finish clears storage then setState({}). Migrating a persisted `{}`
    // adds empty chip arrays, which looks like a resume-able draft.
    if (!createFlowStateHasProgress(state)) return;
    if (heardRef.current) {
      if (differsOnlyInSurfaceColor(heardRef.current, state)) return;
      heardRef.current = null;
    }
    // Another tab ended this draft. The page also changes on its own, and that
    // must not bring the draft back: the other tab would open it.
    if (
      isStoredDraftTakenAway() &&
      answersVersion(state) === answersVersion(lastStoredRef.current)
    ) {
      return;
    }
    const result = writeAnonymousCreateFlowState(state);
    if (result.ok) {
      lastStoredRef.current = state;
      lastWrittenRef.current = state;
      setIsDraftRefused(false);
    } else if (result.ok === false && result.reason === "refused") {
      setIsDraftRefused(true);
    }
    if (result.ok === false && result.reason === "stale") {
      if (staysBesideStoredDraft()) return;
      const newer = readAnonymousCreateFlowState();
      if (!createFlowStateHasProgress(newer)) return;
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event(CREATE_FLOW_DRAFT_TAB_CONFLICT_EVENT));
      }
      appliedFromStorageRef.current = true;
      showStoredDraft(newer, true);
      setDraftSource("browser");
    }
  }, [
    state,
    enableLocalDraftMirroring,
    setBeside,
    showStoredDraft,
    staysBesideStoredDraft,
  ]);

  // After the effect above: the stored draft decides whether this one counts.
  useEffect(() => {
    if (!enableLocalDraftMirroring || lastWrittenRef.current !== state) return;
    if (state.startCounted || !isRuleStarted(state)) return;
    // The answers given meanwhile go into that draft, which has been counted.
    if (isAnyAccountDraftUnread()) return;
    void countStartedRule().then((isCounted) => {
      if (!isCounted) return;
      setState((prev) =>
        prev.startCounted || !isRuleStarted(prev)
          ? prev
          : { ...prev, startCounted: true },
      );
    });
  }, [state, enableLocalDraftMirroring, accountDraftWaits]);

  /** Meaning/signals for core values: survives refresh for signed-in users; merged with anonymous draft when both exist. */
  useEffect(() => {
    if (!enableLocalDraftMirroring) {
      coreValueWriteSkipRef.current = true;
      return;
    }
    if (coreValueWriteSkipRef.current) {
      coreValueWriteSkipRef.current = false;
      return;
    }
    const details = state.coreValueDetailsByChipId;
    if (details === heardDetailsRef.current) return;
    heardDetailsRef.current = null;
    const detailsEmpty = !details || Object.keys(details).length === 0;
    if (detailsEmpty && !createFlowStateHasProgress(stateRef.current)) {
      return;
    }
    if (isBesideRef.current) return;
    writeCoreValueDetailsToLocalStorage(details);
  }, [state.coreValueDetailsByChipId, enableLocalDraftMirroring]);

  useEffect(() => {
    if (!enableLocalDraftMirroring) return;

    const applyStoredDraft = (isFromOtherTab = false) => {
      if (isFromOtherTab && staysBesideStoredDraft()) return;
      const typed = typedBeforeReadRef.current;
      typedBeforeReadRef.current = {};
      const hasTyped = Object.keys(typed).length > 0;
      const from = readAnonymousCreateFlowState();
      const storedDetails = readCoreValueDetailsFromLocalStorage();
      const detailsEmpty = Object.keys(storedDetails).length === 0;
      // The details of the values have a key of their own, which can outlast the
      // draft another tab just took away. Alone they would empty this page.
      const isTakenAway = isFromOtherTab && !createFlowStateHasProgress(from);
      setBeside(false);
      if (isTakenAway || (!createFlowStateHasProgress(from) && detailsEmpty)) {
        // A new object, so the typed words are written now, not at the next change.
        if (hasTyped) setState((prev) => ({ ...prev }));
        return;
      }
      appliedFromStorageRef.current = !hasTyped;
      persistWriteSkipRef.current = !hasTyped;
      showStoredDraft(
        mergeStoredDraftIntoState(from, typed, storedDetails),
        isFromOtherTab,
      );
      setDraftSource("browser");
    };

    const onStorage = (event: StorageEvent) => {
      followMovedDraft();
      const isOfThisDraft = [
        CREATE_FLOW_ANONYMOUS_KEY,
        CREATE_FLOW_ANONYMOUS_REV_KEY,
        CORE_VALUE_DETAILS_STORAGE_KEY,
      ].some((name) => event.key === name + draftCopyNow());
      if (!isOfThisDraft) return;
      applyStoredDraft(true);
    };
    const onSeeded = () => applyStoredDraft();

    applyStoredDraft();
    storedDraftReadRef.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- must land in the same paint as the draft
    setDraftRead(true);
    window.addEventListener(CREATE_FLOW_DRAFT_SEEDED_EVENT, onSeeded);
    window.addEventListener("storage", onStorage);
    return () => {
      storedDraftReadRef.current = false;
      window.removeEventListener(CREATE_FLOW_DRAFT_SEEDED_EVENT, onSeeded);
      window.removeEventListener("storage", onStorage);
    };
  }, [
    enableLocalDraftMirroring,
    setBeside,
    showStoredDraft,
    staysBesideStoredDraft,
  ]);

  const markCreateFlowInteraction = useCallback(() => {
    setInteractionTouched(true);
    // The new answer is only in this browser until Save and exit.
    setDraftSource((from) => (from === "account" ? "browser" : from));
  }, []);

  const setMethodSectionsPinCommitted = useCallback(
    (section: CreateFlowMethodCardFacetSection, committed: boolean) => {
      setState((prevState) => ({
        ...prevState,
        methodSectionsPinCommitted: {
          ...(prevState.methodSectionsPinCommitted ?? {}),
          [section]: committed,
        },
      }));
    },
    [],
  );

  const updateState = useCallback<CreateFlowContextValue["updateState"]>(
    (updates, options) => {
      appliedFromStorageRef.current = false;
      persistWriteSkipRef.current = false;
      if (options?.typed && !storedDraftReadRef.current) {
        Object.assign(typedBeforeReadRef.current, updates);
      }
      setState((prevState) => {
        const merged: CreateFlowState = { ...prevState, ...updates };
        if (updates.communityStructureChipSnapshots !== undefined) {
          merged.communityStructureChipSnapshots = {
            ...(prevState.communityStructureChipSnapshots ?? {}),
            ...updates.communityStructureChipSnapshots,
          };
        }
        if (updates.coreValueDetailsByChipId !== undefined) {
          merged.coreValueDetailsByChipId = {
            ...(prevState.coreValueDetailsByChipId ?? {}),
            ...updates.coreValueDetailsByChipId,
          };
        }
        return merged;
      });
    },
    [],
  );

  const replaceState = useCallback(
    (next: CreateFlowState | ((prev: CreateFlowState) => CreateFlowState)) => {
      appliedFromStorageRef.current = false;
      persistWriteSkipRef.current = false;
      setState(next);
    },
    [],
  );

  const keepSurfaceColor = useCallback(
    (color: string) =>
      replaceState((prev) =>
        createFlowStateHasProgress(prev)
          ? { ...prev, previewSurfaceColor: color }
          : prev,
      ),
    [replaceState],
  );

  const clearState = useCallback(() => {
    const isStoredOneKept =
      isBesideRef.current || isAnotherDraftStored(stateRef.current);
    setBeside(false);
    typedBeforeReadRef.current = {};
    heardRef.current = null;
    heardDetailsRef.current = null;
    setState({});
    setIsDraftRefused(false);
    setInteractionTouched(false);
    setDraftSource("browser");
    if (isStoredOneKept) return;
    clearAnonymousCreateFlowStorage();
    clearCoreValueDetailsLocalStorage();
  }, [setBeside]);

  // Keys cleared here match `STRIP_CUSTOM_RULE_SELECTION_STATE_KEYS` from
  // `lib/create/customRuleFacets.ts` (CUSTOM_RULE_FACETS / CR-92).
  const resetCustomRuleSelections = useCallback(() => {
    setState((prev) => stripCustomRuleSelectionFields(prev));
    // Effect on `state.coreValueDetailsByChipId` clears its dedicated
    // localStorage key when the field goes undefined, so we don't need to
    // touch `clearCoreValueDetailsLocalStorage()` directly here.
  }, []);

  const waitForAccountDraft = useCallback(() => {
    let waiting = true;
    setAccountDraftWaits((n) => n + 1);
    return () => {
      if (!waiting) return;
      waiting = false;
      setAccountDraftWaits((n) => n - 1);
    };
  }, []);

  const loadAccountDraft = useCallback(() => {
    setAccountDraftAttempt((n) => n + 1);
  }, []);

  const contextValue: CreateFlowContextValue = {
    state,
    currentStep,
    updateState,
    replaceState,
    clearState,
    resetCustomRuleSelections,
    setMethodSectionsPinCommitted,
    interactionTouched,
    markCreateFlowInteraction,
    draftRead: draftRead && accountDraftWaits === 0,
    waitForAccountDraft,
    draftSource,
    setDraftSource,
    isBesideOtherDraft,
    isDraftRefused,
    setUnsavedEditCheck,
    setStepForDraft,
    keepSurfaceColor,
    accountDraftAttempt,
    loadAccountDraft,
  };

  return (
    <CreateFlowContext.Provider value={contextValue}>
      {children}
    </CreateFlowContext.Provider>
  );
}

export function useCreateFlow(): CreateFlowContextValue {
  const context = useContext(CreateFlowContext);
  if (!context) {
    throw new Error("useCreateFlow must be used within CreateFlowProvider");
  }
  return context;
}
