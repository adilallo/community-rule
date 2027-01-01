import { expect, test, type Page } from "@playwright/test";
import context from "../../messages/en/create/community/communityContext.json";
import invite from "../../messages/en/create/reviewAndComplete/confirmStakeholders.json";
import finalReview from "../../messages/en/create/reviewAndComplete/finalReview.json";
import { browserDraft, putDraft, ruleTop } from "./helpers";

/** Finishes its own invented Rule as a guest, against the local database. */
const FIRST = "We share food.";
const WORDS = "We cook and share food twice a week.";
const DRAFT = {
  title: "Juniper Street Food Share",
  communityContext: FIRST,
  selectedCoreValueIds: ["ecology"],
  coreValuesChipsSnapshot: [
    { id: "ecology", label: "Ecology", state: "selected" },
  ],
};

const open = (page: Page, step: string) =>
  page.goto(`/create/${step}`, { waitUntil: "networkidle" });

test("a description saved on Review and cleared in its step stays out of the finished Rule", async ({
  page,
}, testInfo) => {
  // Finishing is limited for each address.
  await page.setExtraHTTPHeaders({
    "x-forwarded-for": `e2e-${testInfo.testId}-${Date.now()}`,
  });
  await open(page, "informational");
  await putDraft(page, DRAFT);

  await open(page, "final-review");
  await page
    .getByRole("button", {
      name: finalReview.communityContextEditModal.ariaEditDescription.replace(
        "{description}",
        FIRST,
      ),
      exact: true,
    })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox").fill(WORDS);
  await dialog
    .getByRole("button", {
      name: finalReview.chipEditModal.saveButton,
      exact: true,
    })
    .click();
  await expect(dialog).toBeHidden();
  await expect
    .poll(() => browserDraft(page))
    .toMatchObject({ communityContext: WORDS });

  await open(page, "community-context");
  const box = page.getByRole("textbox", { name: context.inputLabel });
  await expect(box).toHaveValue(WORDS);
  await box.fill("");
  await expect
    .poll(() => browserDraft(page))
    .toMatchObject({ communityContext: "" });
  await page.reload({ waitUntil: "networkidle" });
  await expect(box).toHaveValue("");

  await open(page, "confirm-stakeholders");
  await page
    .getByRole("button", { name: invite.finishWithoutInviting, exact: true })
    .click();
  await page.waitForURL(/\/create\/completed$/);
  for (const reloads of [false, true]) {
    if (reloads) await page.reload({ waitUntil: "networkidle" });
    await expect(
      page.getByRole("heading", { level: 1, name: DRAFT.title }),
    ).toBeVisible();
    expect((await ruleTop(page)).description).toBeNull();
    await expect(page.getByText(WORDS)).toHaveCount(0);
  }
});
