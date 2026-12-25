"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Button from "../../../../components/buttons/Button";
import TextInput from "../../../../components/controls/TextInput";
import Alert from "../../../../components/modals/Alert";
import { useTranslation } from "../../../../contexts/MessagesContext";
import {
  addRuleStakeholder,
  deleteRuleStakeholder,
  fetchRuleStakeholders,
  resendRuleStakeholderInvite,
  type RuleStakeholderListItem,
  type RuleStakeholderMutationResult,
} from "../../../../../lib/create/api";
import {
  inviteOutcomeUnknown,
  watchInvites,
} from "../../../../../lib/create/inviteSync";
import { isInviteEmail } from "../../../../../lib/create/parseInviteEmails";

const STATUS_KEY = {
  pending: "managePublished.pending",
  accepted: "managePublished.accepted",
  sending: "managePublished.sending",
  unsent: "managePublished.unsent",
} as const;

export function PublishedStakeholdersManagePanel({
  ruleId,
}: {
  ruleId: string;
}) {
  const t = useTranslation("create.reviewAndComplete.confirmStakeholders");
  const [items, setItems] = useState<RuleStakeholderListItem[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [bannerError, setBannerError] = useState("");
  const [addBusy, setAddBusy] = useState(false);
  const [busy, setBusy] = useState<{
    id: string;
    action: "remove" | "resend";
  } | null>(null);
  const [sentId, setSentId] = useState<string | null>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const removedIndexRef = useRef<number | null>(null);

  const load = useCallback(async () => {
    setLoadError(false);
    const list = await fetchRuleStakeholders(ruleId);
    if (list === null) {
      setLoadError(true);
      setItems([]);
      return;
    }
    setItems(list);
  }, [ruleId]);

  useEffect(() => {
    void load();
  }, [load]);

  /** Keeps the list on the page when it cannot be read again. */
  const refresh = async () => {
    const list = await fetchRuleStakeholders(ruleId);
    if (list !== null) setItems(list);
  };

  // Without this, focus falls to the page when the removed row goes away.
  useEffect(() => {
    const removedIndex = removedIndexRef.current;
    if (removedIndex === null) return;
    removedIndexRef.current = null;
    const next = listRef.current?.querySelectorAll<HTMLButtonElement>(
      "[data-remove-invite]",
    )[removedIndex];
    (next ?? fieldRef.current)?.focus();
  }, [items]);

  /** The server's own words only where they say more than "try again". */
  const failureText = (
    res: Extract<RuleStakeholderMutationResult, { ok: false }>,
  ): string => {
    if (res.status === 409) return res.error;
    if (res.status !== 429) return t("managePublished.actionFailed");
    if (res.retryAfterMs == null || res.retryAfterMs <= 0) return res.error;
    return t("managePublished.rateLimited").replace(
      "{seconds}",
      String(Math.ceil(res.retryAfterMs / 1000)),
    );
  };

  const handleAdd = async () => {
    setBannerError("");
    setSentId(null);
    setFieldError("");
    const trimmed = email.trim().toLowerCase();
    if (!isInviteEmail(trimmed)) {
      setFieldError(t("managePublished.invalidEmail"));
      return;
    }
    setAddBusy(true);
    const res = await addRuleStakeholder(ruleId, trimmed);
    const alreadyListed = res.ok === false && res.status === 409;
    const settled = inviteOutcomeUnknown(res)
      ? await watchInvites(ruleId, [trimmed], { alreadyListed })
      : null;
    setAddBusy(false);
    if (
      res.ok === true ||
      (settled !== null && settled.sent.length > 0 && !alreadyListed)
    ) {
      setEmail("");
      // An empty field turns Add off, which drops its focus.
      fieldRef.current?.focus();
      void load();
      return;
    }
    if (settled !== null) {
      void refresh();
      if (settled.unknown.length > 0) {
        setBannerError(t("managePublished.noAnswer"));
      } else if (settled.sent.length > 0) {
        setFieldError(t("duplicateEmail"));
      } else setBannerError(failureText(res));
      return;
    }
    // The reader limit and the owner's own address, both written for the field.
    if (res.status === 400) {
      setFieldError(res.error);
      return;
    }
    setBannerError(failureText(res));
  };

  const handleRemove = async (id: string) => {
    setBannerError("");
    setSentId(null);
    setBusy({ id, action: "remove" });
    const res = await deleteRuleStakeholder(ruleId, id);
    setBusy(null);
    // 404: an earlier try that lost its answer already removed them.
    if (res.ok === true || res.status === 404) {
      removedIndexRef.current =
        items?.findIndex((row) => row.id === id) ?? null;
      void load();
      return;
    }
    setBannerError(failureText(res));
  };

  const handleResend = async (id: string) => {
    setBannerError("");
    setSentId(null);
    setBusy({ id, action: "resend" });
    const res = await resendRuleStakeholderInvite(ruleId, id);
    setBusy(null);
    void refresh();
    if (res.ok === true) {
      setSentId(id);
      return;
    }
    setBannerError(
      inviteOutcomeUnknown(res) && res.status !== 409
        ? t("managePublished.noAnswer")
        : failureText(res),
    );
  };

  return (
    <section className="flex w-full flex-col gap-4 pt-1 pb-2">
      {bannerError ? (
        <Alert
          type="banner"
          status="danger"
          size="s"
          title={bannerError}
          onClose={() => setBannerError("")}
        />
      ) : null}

      <p role="status" className="sr-only">
        {sentId ? t("managePublished.sent") : null}
      </p>

      {loadError ? (
        <p className="text-small-paragraph text-[var(--color-border-default-utility-negative)]">
          {t("managePublished.loadFailed")}
        </p>
      ) : items === null ? (
        <p className="text-small-paragraph text-[var(--color-content-default-secondary)]">
          {t("managePublished.loading")}
        </p>
      ) : items.length === 0 ? (
        <p className="text-small-paragraph text-[var(--color-content-default-tertiary)]">
          {t("managePublished.empty")}
        </p>
      ) : (
        <ul
          ref={listRef}
          className="flex w-full flex-col border-t border-[var(--color-border-default-secondary)]"
        >
          {items.map((row) => (
            <li
              key={row.id}
              className="flex items-center gap-[var(--space-300)] border-b border-[var(--color-border-default-secondary)] py-[var(--space-200)]"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="truncate text-medium-paragraph text-[var(--color-content-default-primary)]">
                  {row.email}
                </span>
                <span className="text-x-small-paragraph text-[var(--color-content-default-tertiary)]">
                  {row.id === sentId
                    ? t("managePublished.sent")
                    : t(STATUS_KEY[row.status])}
                </span>
              </div>
              <div className="flex shrink-0 flex-wrap justify-end gap-2">
                {row.status === "pending" || row.status === "unsent" ? (
                  <Button
                    type="button"
                    size="small"
                    buttonType="ghost"
                    palette="default"
                    disabled={busy?.id === row.id && busy.action !== "resend"}
                    loading={busy?.id === row.id && busy.action === "resend"}
                    onClick={() => void handleResend(row.id)}
                    ariaLabel={t("managePublished.resendAria").replace(
                      "{email}",
                      row.email,
                    )}
                  >
                    {t("managePublished.resend")}
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="small"
                  buttonType="ghost"
                  palette="default"
                  data-remove-invite
                  disabled={busy?.id === row.id && busy.action !== "remove"}
                  loading={busy?.id === row.id && busy.action === "remove"}
                  onClick={() => void handleRemove(row.id)}
                  ariaLabel={t("managePublished.removeAria").replace(
                    "{email}",
                    row.email,
                  )}
                >
                  {t("managePublished.remove")}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-start gap-[var(--space-200)]">
        <div className="min-w-0 flex-1">
          <TextInput
            ref={fieldRef}
            id="published-stakeholder-email"
            type="email"
            inputSize="medium"
            className="min-h-11"
            hasHelpIcon={false}
            label={t("managePublished.emailLabel")}
            placeholder={t("managePublished.emailPlaceholder")}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setFieldError("");
            }}
            error={Boolean(fieldError)}
            textHint={fieldError || false}
            autoComplete="email"
          />
        </div>
        <div className="shrink-0 pt-[28px]">
          <Button
            type="button"
            size="large"
            buttonType="outline"
            palette="default"
            disabled={items === null || email.trim() === ""}
            loading={addBusy}
            onClick={() => void handleAdd()}
          >
            {t("managePublished.addInvite")}
          </Button>
        </div>
      </div>
    </section>
  );
}
