"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMessages } from "../../../../contexts/MessagesContext";
import { CreateFlowHeaderLockup } from "../../components/CreateFlowHeaderLockup";
import { CreateFlowStepShell } from "../../components/CreateFlowStepShell";
import { COMMUNITY_TITLE_FIELD_MAX_LENGTH } from "../../components/FinalReviewTitleEditModal";
import { useCreateFlow } from "../../context/CreateFlowContext";
import { useCreateFlowUploadBusy } from "../../context/CreateFlowUploadBusyContext";
import { useCommunityAvatarDisplayUrl } from "../../hooks/useCommunityAvatarDisplayUrl";
import { useCommunityAvatarUpload } from "../../hooks/useCommunityAvatarUpload";
import { useCreateFlowMdUp } from "../../hooks/useCreateFlowMdUp";
import { useFitsCreateFlowMain } from "../../hooks/useFitsCreateFlowMain";
import type { CreateFlowState } from "../../types";
import { CREATE_ROUTES, createFlowStepPath } from "../../utils/createFlowPaths";
import {
  communityAnswersPatch,
  communityCardAnswers,
  communityKindChoices,
  communityScaleChoices,
  communitySizeChoices,
  type CommunityCardAnswer,
} from "../../../../../lib/create/communityCardAnswers";
import { communityInitialsFromTitle } from "../../../../../lib/create/communityInitials";
import {
  CREATE_FLOW_CITY_MAX_CHARS,
  CREATE_FLOW_DESCRIPTION_MAX_CHARS,
} from "../../../../../lib/create/createFlowFieldLimits";
import { clearPendingCommunityAvatarFile } from "../../../../../lib/create/pendingCommunityAvatarUpload";
import { setupTraitsFromTickedIds } from "../../../../../lib/create/setupTraits";
import {
  COMMUNITY_CARD_DESCRIPTION_TEXT,
  COMMUNITY_CARD_NAME_TEXT,
  CommunityCard,
  communityCardOpenerId,
  type CommunityCardPart,
} from "./CommunityCard";
import {
  CommunityCardChecks,
  CommunityCardInlineEdit,
  CommunityCardList,
  CommunityCardPanel,
  CommunityCardTextForm,
} from "./CommunityCardPanel";

const ids = (answers: readonly CommunityCardAnswer[]) =>
  answers.map(({ id }) => id);

/** Create Community review. Figma: "Review" (19706:12135, card 26763:422224) */
export function CommunityReviewScreen() {
  const router = useRouter();
  const copy = useMessages().create.community;
  const card = copy.review.card;
  const { state, updateState, markCreateFlowInteraction, draftRead } =
    useCreateFlow();
  const mdUp = useCreateFlowMdUp();
  const [rowRef, fits] = useFitsCreateFlowMain();

  /**
   * Leftover pin from an older draft: go on to the template path. The pin stays
   * so decks skip the engine. The ref stops StrictMode's second mount from
   * replacing the route twice.
   */
  const firedRedirectRef = useRef(false);
  /** Leave empties the draft before the next page opens. That is no empty visit. */
  const hadNameRef = useRef(false);
  const pending = state.pendingTemplateAction;
  const answers = communityCardAnswers(state, copy);
  const { name } = answers;
  useEffect(() => {
    if (name) hadNameRef.current = true;
    if (firedRedirectRef.current) return;
    if (pending) {
      firedRedirectRef.current = true;
      router.replace(
        createFlowStepPath(
          pending.mode === "customize" ? "core-values" : "community-name",
        ),
      );
    } else if (draftRead && !name && !hadNameRef.current) {
      firedRedirectRef.current = true;
      router.replace(CREATE_ROUTES.createFirstStep);
    }
  }, [router, pending, draftRead, name]);

  const [open, setOpen] = useState<CommunityCardPart | null>(null);
  // An object, so that saving the same part twice moves focus both times.
  const [focusAfter, setFocusAfter] = useState<{
    part: CommunityCardPart;
  } | null>(null);
  const close = useCallback(() => {
    if (open) setFocusAfter({ part: open });
    setOpen(null);
  }, [open]);
  const onOpen = (part: CommunityCardPart) => {
    if (part === open) close();
    else if (part === "logo" && !logoUrl) avatar.handlePickFile();
    else setOpen(part);
  };

  useEffect(() => {
    if (!focusAfter) return;
    document.getElementById(communityCardOpenerId(focusAfter.part))?.focus();
  }, [focusAfter]);

  const save = (
    patch: Partial<CreateFlowState>,
    part: CommunityCardPart | null = open,
  ) => {
    markCreateFlowInteraction();
    updateState(patch);
    if (part) setFocusAfter({ part });
    setOpen(null);
  };

  const { fileInputRef, ...avatar } = useCommunityAvatarUpload();
  const { setBusy: setUploadBusy } = useCreateFlowUploadBusy();
  useEffect(() => {
    setUploadBusy(avatar.busy);
    return () => setUploadBusy(false);
  }, [avatar.busy, setUploadBusy]);
  const storedLogoUrl = useCommunityAvatarDisplayUrl(state.communityAvatarUrl);
  const [logoRemoved, setLogoRemoved] = useState(false);
  const logoUrl =
    logoRemoved && !state.communityAvatarUrl ? null : storedLogoUrl;
  const removeLogo = () => {
    void clearPendingCommunityAvatarFile();
    setLogoRemoved(true);
    save({ communityAvatarUrl: undefined, communityAvatarFileName: undefined });
  };

  if (pending || !name) return null;

  const kindIds = ids(answers.kinds);
  const scaleIds = ids(answers.scales);
  const setupIds = ids(answers.setup);
  const structure = copy.communityStructure;
  const moreKinds = communityKindChoices(
    state,
    copy,
    "otherOrganizationTypes",
  ).filter(({ id }) => id !== "other" && !kindIds.includes(id));

  const text = {
    name: {
      label: copy.communityName.inputLabel,
      value: name,
      maxLength: COMMUNITY_TITLE_FIELD_MAX_LENGTH,
      // A community always has a name: clearing it keeps the old one.
      onSave: (value: string) => save({ title: value.trim() || name }),
    },
    description: {
      label: copy.communityContext.inputLabel,
      value: answers.description ?? "",
      maxLength: CREATE_FLOW_DESCRIPTION_MAX_CHARS,
      onSave: (value: string) => save({ communityContext: value.trim() }),
    },
  };

  const list = (
    title: string,
    items: readonly CommunityCardAnswer[],
    currentId: string | undefined,
    onPick: (_id: string) => void,
  ) => ({
    title,
    children: (
      <CommunityCardList
        label={title}
        items={items}
        currentId={currentId}
        onPick={onPick}
      />
    ),
  });

  const openPanel = (part: CommunityCardPart) => {
    switch (part.startsWith("setup:") ? "setup" : part) {
      case "logo":
        return {
          title: card.logoTitle,
          children: (
            <CommunityCardList
              isMenu
              label={card.logoTitle}
              items={[
                { id: "upload", label: card.uploadLogo },
                { id: "remove", label: card.removeLogo },
              ]}
              onPick={(id) => {
                if (id === "remove") return removeLogo();
                close();
                avatar.handlePickFile();
              }}
            />
          ),
        };
      case "name":
        return {
          title: copy.communityName.title,
          children: (
            <CommunityCardTextForm {...text.name} doneLabel={card.done} />
          ),
        };
      case "description":
        return {
          title: copy.communityContext.title,
          widthClassName: "w-[552px]",
          children: (
            <CommunityCardTextForm
              {...text.description}
              placeholder={copy.communityContext.placeholder}
              countTemplate={copy.communityContext.characterCountTemplate}
              doneLabel={card.done}
            />
          ),
        };
      case "place":
        return {
          title: copy.communityContext.locationLabel,
          widthClassName: "w-[353px]",
          children: (
            <CommunityCardTextForm
              label={copy.communityContext.locationLabel}
              value={answers.place ?? ""}
              maxLength={CREATE_FLOW_CITY_MAX_CHARS}
              placeholder={copy.communityContext.locationPlaceholder}
              hint={copy.communityContext.locationHint}
              doneLabel={card.done}
              doneBeside={mdUp}
              onSave={(value) => save({ communityLocation: value.trim() })}
            />
          ),
        };
      case "kind":
        return list(
          structure.mainKindMultiSelect.label,
          communityKindChoices(state, copy, "organizationTypes"),
          kindIds[0],
          (id) =>
            save(
              communityAnswersPatch(state, {
                kinds: [id, ...kindIds.slice(1).filter((kind) => kind !== id)],
              }),
            ),
        );
      case "addKind":
        return list(
          structure.otherKindMultiSelect.label,
          moreKinds,
          undefined,
          (id) =>
            save(
              communityAnswersPatch(state, { kinds: [...kindIds, id] }),
              moreKinds.length > 1 ? "addKind" : "kind",
            ),
        );
      case "size":
        return list(
          copy.communitySize.header.title,
          communitySizeChoices(copy),
          answers.size?.id,
          (id) => save({ selectedCommunitySizeIds: [id] }),
        );
      case "stage":
        return list(
          structure.maturityMultiSelect.label,
          structure.maturityOptions,
          answers.maturity?.id,
          (id) => save(communityAnswersPatch(state, { maturity: id })),
        );
      case "setup":
        return {
          title: card.goodToKnowTitle,
          widthClassName: "w-[552px]",
          children: (
            <CommunityCardChecks
              label={card.goodToKnowTitle}
              options={copy.setupQuestions.questions}
              value={setupIds}
              doneLabel={card.done}
              onSave={(ticked) =>
                save(
                  { setupTraits: setupTraitsFromTickedIds(ticked) },
                  // The chip that opened the list goes when its answer does.
                  ticked.some((id) => part === `setup:${id}`) ? part : "setup",
                )
              }
            />
          ),
        };
      default: {
        // "scale" adds the first place of work, "scale:<id>" changes that one.
        const current = part.split(":")[1];
        return list(
          structure.scaleMultiSelect.label,
          communityScaleChoices(copy),
          current,
          (id) =>
            save(
              communityAnswersPatch(state, {
                scales: current
                  ? [
                      ...new Set(
                        scaleIds.map((scale) =>
                          scale === current ? id : scale,
                        ),
                      ),
                    ]
                  : [id],
              }),
              `scale:${id}`,
            ),
        );
      }
    }
  };

  const inline =
    mdUp && (open === "name" || (open === "description" && answers.description))
      ? open
      : null;

  return (
    <CreateFlowStepShell className="pb-[var(--space-800)] pt-3 md:pb-[var(--space-800)] md:pt-11 lg:py-0 tall:lg:my-auto">
      <div
        ref={rowRef}
        className={`flex w-full min-w-0 flex-col gap-[var(--space-600)] md:gap-[var(--space-1000)] lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-[var(--space-600)] lg:py-[18px] ${
          fits ? "tall:lg:items-center" : ""
        }`}
      >
        <div
          className={`title-column lg:col-span-4 lg:pt-5 ${fits ? "tall:lg:pt-0" : ""}`}
        >
          <CreateFlowHeaderLockup
            title={copy.review.header.title}
            description={copy.review.header.description}
          />
          {avatar.errorMessage ? (
            <p
              role="alert"
              className="text-small-paragraph pt-[var(--space-300)] text-[color:var(--color-content-default-negative-primary)]"
            >
              {avatar.errorMessage}
            </p>
          ) : null}
        </div>
        <div className="relative min-w-0 lg:col-span-8">
          <input
            ref={fileInputRef}
            type="file"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            accept={avatar.accept}
            onChange={avatar.handleFileChange}
          />
          <CommunityCard
            copy={card}
            answers={answers}
            logoUrl={logoUrl}
            initials={communityInitialsFromTitle(name)}
            logoBusy={avatar.busy}
            mdUp={mdUp}
            open={open}
            onOpen={onOpen}
            onRemoveKind={(id) =>
              save(
                communityAnswersPatch(state, {
                  kinds: kindIds.filter((kind) => kind !== id),
                }),
                "addKind",
              )
            }
            canAddKind={moreKinds.length > 0}
            panel={
              open && !inline ? (
                <CommunityCardPanel
                  key={open}
                  mdUp={mdUp}
                  openerId={communityCardOpenerId(open)}
                  onClose={close}
                  {...openPanel(open)}
                />
              ) : null
            }
            inlineEdit={
              inline ? (
                <CommunityCardInlineEdit
                  key={inline}
                  {...text[inline]}
                  openerId={communityCardOpenerId(inline)}
                  doneLabel={card.done}
                  textClassName={
                    inline === "name"
                      ? COMMUNITY_CARD_NAME_TEXT
                      : COMMUNITY_CARD_DESCRIPTION_TEXT
                  }
                  onClose={close}
                />
              ) : null
            }
          />
        </div>
      </div>
    </CreateFlowStepShell>
  );
}
