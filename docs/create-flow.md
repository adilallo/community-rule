# Create rule flow (custom wizard) — canonical reference

Product/engineering reference for the **custom** “Create rule” experience: URL order, persistence, and entry points. **Canon wizard** alignment (docs, `[screenId]` routing, footer progress) shipped under **[CR-89](https://linear.app/community-rule/issue/CR-89/product-canon-custom-create-rule-wizard-routes-resume-progress-repo)** (**Done**). **Draft resume vs profile**, server hydration, and “new rule” vs **continue draft** are tracked with **[CR-86](https://linear.app/community-rule/issue/CR-86/backend-profile-dashboard-account-figma-profile)** (profile dashboard). See also [docs/guides/backend-linear-tickets.md](guides/backend-linear-tickets.md) **Ticket 17**.

---

## Product stages (Figma)

The Figma **Create Community** sequence is the **source of truth** for the first segment of the wizard. After **`review`**, the flow continues with **Create Custom CommunityRule** and **Review and complete** stages. The shipped URL sequence in [`FLOW_STEP_ORDER`](../app/(app)/create/utils/flowSteps.ts) **follows that trajectory**; stages are a **product** slice of that linear order, not separate routers today.

| Stage (Figma) | Purpose (summary) | `CreateFlowStep` values (in order) |
| --- | --- | --- |
| **Create Community** | Intro, naming, structure, context, optional place, size, optional setup questions, upload, save progress (email), then community review. | `informational` → `community-name` → `community-structure` → `community-context` → `community-place` → `community-size` → `setup-questions` → `community-upload` → `community-save` → `review` |
| **Create Custom CommunityRule** | Author the CommunityRule content and structure (core values + four card-stack categories). | `core-values` → `communication-methods` → `membership-methods` → `decision-approaches` → `conflict-management` |
| **Review and complete** | Final card, invite members, finish, success. | `final-review` → `confirm-stakeholders` → `completed` |

Treat these stages as the **canonical product sections** when adding chrome (e.g. stage headers, progress copy), breaking work across teams, or reusing flows in other surfaces. **Layout kind** is **not** encoded in the URL; it lives in [`CREATE_FLOW_SCREEN_REGISTRY`](../app/(app)/create/utils/createFlowScreenRegistry.ts) (Figma node id + `layoutKind` per step). Figma still names eight layout kinds: **informational**, **text**, **select**, **upload**, **review**, **card**, **right-rail**, **completed**. Question-and-options steps (**select**, **card**, **right-rail**) share [`CreateFlowTwoColumnSelectShell`](../app/(app)/create/components/CreateFlowTwoColumnSelectShell.tsx) and [`Selection`](../app/components/cards/Selection/) size variants (`s` chip, `m` tile, `l` row). `app/(app)/create/screens/` still mirrors the Figma kind names.

**Create from template:** Starting from a template skips size, kind, scale, maturity, and the six setup questions. The group enters only name, description, place, and photo. There is no recommendation engine on this path. **Customize** opens a dialog, then walks values and the four decks. Each deck shows only the template’s cards until **See all** opens the rest, with the template’s cards first. **Use without changes** skips the dialog and decks and runs the name, description, place, and photo screens, then final review with the template’s cards. Identity is collected in the Customize dialog or on those four screens. Final review shows the name and description as text on every path. The pin is `pendingTemplateAction: { slug, mode }` on `CreateFlowState`.

---

## Step order and URLs

Order is defined in code by [`FLOW_STEP_ORDER`](../app/(app)/create/utils/flowSteps.ts) and the [`CreateFlowStep`](../app/(app)/create/types.ts) type. Wizard steps use a **single dynamic route**: [`app/(app)/create/[screenId]/page.tsx`](../app/(app)/create/[screenId]/page.tsx), which validates `screenId` and renders [`CreateFlowScreenView`](../app/(app)/create/screens/CreateFlowScreenView.tsx). Implementation files are grouped under [`app/(app)/create/screens/`](../app/(app)/create/screens/) by Figma **layout kind** (subfolders: informational, text, select, upload, review, card, right-rail, completed). **`/create`** redirects to the first step.

| Order | Figma stage | Step ID (`screenId`) | Path |
| ----: | ----------- | -------------------- | ---- |
| 1 | Create Community | `informational` | `/create/informational` |
| 2 | Create Community | `community-name` | `/create/community-name` |
| 3 | Create Community | `community-structure` | `/create/community-structure` |
| 4 | Create Community | `community-context` | `/create/community-context` |
| 5 | Create Community | `community-place` | `/create/community-place` |
| 6 | Create Community | `community-size` | `/create/community-size` |
| 7 | Create Community | `setup-questions` | `/create/setup-questions` |
| 8 | Create Community | `community-upload` | `/create/community-upload` |
| 9 | Create Community | `community-save` | `/create/community-save` |
| 10 | Create Community (review frame) | `review` | `/create/review` |
| 11 | Create Custom CommunityRule | `core-values` | `/create/core-values` |
| 12 | Create Custom CommunityRule | `communication-methods` | `/create/communication-methods` |
| 13 | Create Custom CommunityRule | `membership-methods` | `/create/membership-methods` |
| 14 | Create Custom CommunityRule | `decision-approaches` | `/create/decision-approaches` |
| 15 | Create Custom CommunityRule | `conflict-management` | `/create/conflict-management` |
| 16 | Review and complete | `final-review` | `/create/final-review` |
| 17 | Review and complete | `confirm-stakeholders` | `/create/confirm-stakeholders` |
| 18 | Review and complete | `completed` | `/create/completed` |

**Primary entry:** every **Create rule** control, in the header, on a page and on Profile, goes through [`useCreateRuleLink`](../app/hooks/useCreateRuleLink.ts). It always opens the first step and asks nothing. With a draft in this browser or in the account, the first step shows that draft: its name as the title, a line that says where the draft is saved, the progress bar at the saved step, and **Continue** to that step. **Start a new Rule** there asks **Delete your draft and start a new Rule?**. **Keep my draft** closes the question and changes nothing. **Start a new Rule** deletes both drafts and leaves an empty first step. A yes covers only the draft it was asked about, so it asks again when another tab or device changed the draft while the question was open. While a login is still saving the browser's draft in the account, the question waits up to three seconds for it, and a draft deleted meanwhile is not put back. **Finish** (first publish or a saved edit of a finished Rule) clears the browser draft, so the next Create rule has no draft to show.

**First step with a draft:** the line follows where the shown draft came from (`draftSource`), not whether someone is logged in. Loaded from the account and not changed since: **in your account**. Anything else: **in this browser**. The saved step is the last question reached: looking at the draft on the first step does not change it (`draftStepToKeep`, `draftStepToContinue`). If the account's draft cannot be read and this browser has no copy, the notice with **Try again** stays open and **Continue** is off, because going on would start a second draft over one nobody has seen.

Active step for chrome and navigation is resolved from the pathname via [`parseCreateFlowScreenFromPathname`](../app/(app)/create/utils/flowSteps.ts) inside [`useCreateFlowNavigation`](../app/(app)/create/hooks/useCreateFlowNavigation.ts).

### Custom-rule facet catalog and `/create` path helpers (CR-92)

**[`CUSTOM_RULE_FACETS`](../lib/create/customRuleFacets.ts)** is the single table for template category keys, `CreateFlowStep`, footer confirm bindings, `selected*` / strip keys, and the four `GET /api/create-flow/methods?section=` ids. Update that module (and related tests) when adding or renaming a custom-rule facet instead of scattering new switches across `applyTemplatePrefill`, `customRuleConfirmFooterSteps`, `buildFinalReviewCategories`, `stripCustomRuleSelectionFields`, etc.

**[`createFlowPaths`](../app/(app)/create/utils/createFlowPaths.ts)** centralises `/create/{step}` builders and shared constants (`CREATE_ROUTES`, `syncDraft` helpers). Prefer these over raw string literals in layout, hooks, and redirects.

Wizard step → React screen rendering lives in [`createFlowScreenComponents.tsx`](../app/(app)/create/screens/createFlowScreenComponents.tsx) (`renderCreateFlowScreen`), paired with [`CREATE_FLOW_SCREEN_REGISTRY`](../app/(app)/create/utils/createFlowScreenRegistry.ts) for Figma/layout metadata.

### The place (`community-place`)

A search with up to four matches from `POST /api/places/search`. A pick, or **Keep** for words the list does not have, goes into the draft at once: `communityLocation` holds the words and `communityPlace` the listed place. `communityPlace` counts only while its label is what `communityLocation` says ([`placeOf`](../lib/create/communityPlace.ts)), because an older tab can change the words alone. Words that are neither picked nor kept stay out of the draft, so **Skip** leaves an earlier place as it was; emptying the field and pressing the button removes it. From the community card the button says **Confirm** and saves the words as written, as **Continue** does in the Customize dialog. The rules are in [`placeAnswer`](../app/(app)/create/utils/placeAnswer.ts).

### Changing an answer from the community card (`review`)

Nothing is edited on the card itself. Each pencil and chip opens the step that first asked the answer, as `/create/{step}?reviewReturn=review`. [`communityCardVisit`](../app/(app)/create/utils/communityCardVisit.ts) holds which step that is and keeps the answers from before in `sessionStorage`; [`useCommunityCardStep`](../app/(app)/create/hooks/useCommunityCardStep.ts) runs the way back.

- **Confirm** keeps the new answers and goes back to the card, never on to the next step.
- **Back**, in the footer or the browser, puts the earlier answers of that step back, also after a reload.
- **Save and exit** saves the new answers. The saved step is `review`, so a saved draft opens on the card.
- Focus goes back to the pencil or chip that was pressed.

### Stakeholder emails (`confirm-stakeholders`)

**Send invitations** also takes a valid address still in the box. A wrong one, or one over the limit, shows its error under the field and nothing is sent. This happens before a guest is asked to log in. The browser that asked for the login remembers it in **`create-flow-invites-pending`**, and [`PostLoginDraftTransfer`](../app/(app)/create/PostLoginDraftTransfer.tsx) sends once the draft is in the account. The mark covers only the answers the link went out with: with a changed Rule or list, or something typed while the draft moves over, nothing is sent and the person presses **Send invitations** again. The link itself carries no such mark, so a link opened in another browser never sends mail on its own: there the person presses **Send invitations** again.

The step persists **`stakeholderEmails`** on `CreateFlowState` (validated on `PUT /api/drafts/me`). On **first publish** (`POST /api/rules`) **with a session**, the server records [`RuleStakeholder`](../prisma/schema.prisma) rows and emails each address a one-time link to [`GET /api/invites/rule-stakeholder/verify`](../app/api/invites/rule-stakeholder/verify/route.ts). A row has `sendingAt` set until its mail has gone out. A page that gets no answer reads the list to learn who was mailed ([`lib/create/inviteSync.ts`](../lib/create/inviteSync.ts)), so it never counts them as failed by guessing. Guests can still publish; invites are skipped until they sign in. Opening the link creates or signs in the account for that email and redirects to the public rule; the rule also appears on the invitee’s **profile** with **view** access (not manage). **After publish**, owners manage invites from **Profile** or from **Share** on the finished Rule, which open **`/create/confirm-stakeholders?manageStakeholders=1`** (same screen layout as the pre-publish step, backed by [`GET` / `POST` `DELETE` / resend](../app/api/rules/[id]/stakeholders/route.ts)). **`PATCH /api/rules/[id]`** still does not read stakeholder emails from the wizard draft. Saving that edit leaves the account's draft alone, unless it is the save the edit itself came from.

### Fresh start vs continue draft (signed-in + sync)

**Established pattern:** a draft is deleted or replaced only after a person says so in [`draftQuestion.json`](../messages/en/components/draftQuestion.json)'s words: before **Start a new Rule** on the first step starts over, before a template replaces the agreements, before a finished Rule is opened for editing or inviting, and before **Save and exit** replaces another draft on the account. **Continue** and **Delete** on a Profile Draft card ask with Profile's own words. Finish of a Rule clears the browser draft so the next Create rule is a new one. Both guests and signed-in people can **publish**. Guest Rules are **private** (`userId` null): this browser can read them via httpOnly **`cr_rule_claim`**, they are not listed, and `/rules/{id}` is not a public URL until Share. The header reads **Exit** until the first answer is written and **Save and exit** from then on, for everyone (`shouldOfferCreateFlowSaveAndExit`). Completed reads **Done**, and a fresh copy reads **Save and exit**: both leave at once, with nothing left to save. **Edit** on a finished Rule opens **`/create/edit-rule`**, whose header has no Exit: its footer has **Cancel** (back to the finished Rule, the changes are dropped) and **Save changes**. A template preview has no Exit either. No screen from the first step to the finished Rule requires a login or an email. Login is asked only when someone chooses it: Save your progress, Send invitations, Share, or Log in. Signed-in users may **PUT** `/api/drafts/me` when `NEXT_PUBLIC_ENABLE_BACKEND_SYNC=true`.

- **Create rule entry:** use [`CreateRuleButton`](../app/components/buttons/CreateRuleButton/index.tsx) for a button, or [`useCreateRuleLink`](../app/hooks/useCreateRuleLink.ts) for anything else. Both open the first step, which shows a draft if there is one.
- **Continue saved draft** (profile): do **not** call `prepareFreshCreateFlowEntry`. If the browser already holds a **different** draft, ask before replacing it (`replaceDraft` on profile). Keep `create-flow-anonymous` and the core-value details key unchanged when they keep the browser draft. After they confirm — or when the browser is empty / already holds this saved draft — refetch `GET /api/drafts/me` and write that snapshot into those keys (see [`ProfilePageClient`](../app/(app)/profile/ProfilePageClient.tsx) `handleContinueDraft`), then navigate to **`/create/{savedStep}`**. The wizard reads that snapshot on mount, including when backend sync is off. Do not clear those keys and wait for a second fetch.
- **Confirmed wipe:** [`prepareFreshCreateFlowEntry`](../app/(app)/create/utils/prepareFreshCreateFlowEntry.ts) still clears **`create-flow-anonymous`** and, when sync is on, **`DELETE`s `/api/drafts/me`**. Use it only after the person agrees to start over. Pass `accountDraft`, the draft as it was read for the question, so a version saved since on another device stays.

**Templates:** catalog clicks do **not** touch a draft. **Use without changes** / **Customize** ask when the draft already holds agreements, then replace those and keep the community's name and answers.

---

## Auxiliary route (not a wizard step or Figma stage)

| Path | Purpose |
| --- | --- |
| `/create/review-template/[slug]` | Template preview in the create shell; uses the same layout/footer chrome as other create pages but **is not** part of `FLOW_STEP_ORDER` **or** the three Figma stages above. |
| `/create/templates` | In-flow template catalog after review **Create from template**. Same create chrome (Back, Exit or Save and exit); cards link to `/create/review-template/[slug]?fromFlow=1`. Marketing `/templates` stays the public catalog. |

From that page, **Customize** opens a dialog for name, optional logo, description (“What does your community do?”), and optional place, with the same search as the place step. Continue prefills the template’s cards and values (via [`buildTemplateCustomizePrefill`](../lib/create/applyTemplatePrefill.ts) plus catalog copy from [`templatePresetDetailsFromPrefill`](../lib/create/applyTemplatePrefill.ts)), pins `pendingTemplateAction: { slug, mode: "customize" }`, and routes to **`/create/core-values`**. Size, kind, scale, maturity, and setup questions are skipped. The decks show the template’s cards first, then the rest of the deck, with no RECOMMENDED tag, no seven-card cut, and no engine call (`templateDeck` in [`deckRecommend.ts`](../lib/create/deckRecommend.ts)). Confirm on each deck walks communication → membership → decisions → conflict → final review. Back from values returns to template review; Back from named final review returns to the conflict deck.

**No Exit on template preview.** The header of `/create/review-template/[slug]` holds only the logo, with or without `?fromFlow=1`. The footer's **Back** returns to the catalog the person came from. The template is read on the server; the footer's two buttons stay disabled until it is on the page, and for good when the slug names no template.

**Use without changes** skips the dialog, seeds the template’s cards (chip ids from [`templateChips.json`](../data/templates/templateChips.json) plus `state.sections` titles), pins `pendingTemplateAction: { slug, mode: "useWithoutChanges" }`, and routes to **`/create/community-name`**. From there Continue walks description (`community-context`), place (`community-place`), then photo (`community-upload`), then **`/create/final-review`**. Direct catalog entry clears leftover identity so those screens start empty. In-flow keeps the community answers already given so the screens are pre-filled. Back from name returns to template review; Back from final review returns to the photo screen. Continue on final review waits for a name, then opens **Invite your members** with no login. **Finish without inviting** publishes and shows the finished Rule. **Send invitations** while logged out opens **Log in to invite your members**. The link comes back to Invite your members and sends them without a second press. Guests can publish without signing in (`POST /api/rules` with `userId` null); stakeholder invites are sent only when a session exists. Every card that reads the group’s share uses three quarters (`LAUNCH_SUPERMAJORITY_SHARE`); final review does not ask for a share.

**The pin stays for the rest of the wizard** so decks skip the engine and Back knows the path. If a leftover pin lands on `/create/review`, [`CommunityReviewScreen`](../app/(app)/create/screens/review/CommunityReviewScreen.tsx) `replace`s to `core-values` (Customize) or `community-name` (Use without changes).

- **Customize** — dialog, then values and the four decks, then final review with the dialog’s Community name filled in as text. Add chips on final review open that template deck or the template values; Confirm returns to final review (`?reviewReturn=final-review`).
- **Use without changes (direct)** — home Popular templates, `/templates` without `fromFlow`, or a pasted review-template URL. Identity is collected on the name, description, place, and photo screens. Back from name returns to template review.
- **Use without changes (in-flow)** — `/create/review` → `/create/templates` → template. Community identity is already collected and pre-fills those three screens. Back from name still returns to template review.

**Direct entry vs in-flow template pick.** The same `/create/review-template/[slug]` URL is reached from two different origins. **Direct** picks (home Popular templates, `/templates`) do not wipe a draft on click. **Use without changes** and **Customize** ask before replacing a draft, then seed from the template. Direct entry drops a leftover logo and setup answers. **In-flow** picks (`/create/templates?fromFlow=1`) keep the community name, description, place, and photo already given. A hydration latch stops a saved server draft from overwriting the template after apply.

| Origin | Click-site behavior | URL the user lands on |
| --- | --- | --- |
| Home marketing "Popular templates" ([`RuleStack.container.tsx`](../app/components/sections/RuleStack/RuleStack.container.tsx)) | navigate only; apply asks before replacing a draft | `/create/review-template/[slug]` |
| `/templates` index ([`TemplatesPageClient.tsx`](../app/(marketing)/templates/TemplatesPageClient.tsx)) visited directly / via pasted URL | `fromFlow` absent → navigate only | `/create/review-template/[slug]` |
| In-flow: `/create/review` footer "Create from template" → `/create/templates` → template click | no fresh-entry prep; cards are `?fromFlow=1` links | `/create/review-template/[slug]?fromFlow=1` |

Only one `?fromFlow=1` marker exists on template-review URLs. In-flow catalog clicks on `/create/templates` always include it so **Use without changes** can keep in-flow identity instead of clearing it. Profile **Create from template** uses marketing `/templates` without that marker, so a saved draft is not treated as this community’s name. Templates on `/templates` and `/create/templates` show in curated order with no RECOMMENDED tag; facet scoring is unused.

**Resume from profile** remains explicit-only: **Continue** refetches the server draft and writes it into the browser after asking when a different browser draft would be replaced, then opens `/create/{step}`, or **`/create/edit-rule`** when the draft holds changes to a finished Rule. There is no automatic “pick template from marketing → silently merge server draft” path.

**Final-review Rule category chips** are derived from `CreateFlowState` via [`buildFinalReviewCategoriesFromState`](../lib/create/buildFinalReviewCategories.ts): for the Customize / plain custom-rule path it resolves `selected{Communication,Membership,DecisionApproach,ConflictManagement}MethodIds` against the curated method presets in `messages/en/create/customRule/*.json`, and `buildCoreValuesForDocument` supplies the `Values` row from `coreValuesChipsSnapshot` + `selectedCoreValueIds`. For the Use-without-changes path the template body lives in `state.sections`; the helper renders `categoryName` + entry titles directly, and preset ids from the chip file keep chips editable. The demo chips shipped in `finalReview.json` remain the fallback only when nothing in state resolves to any chip (e.g. direct navigation for development).

---

## Persistence and exit

| Mode | Where progress lives | Save & Exit / publish |
| --- | --- | --- |
| **Anonymous** | `localStorage` key **`create-flow-anonymous`** | **Save and exit** opens **Save your progress?**: a link saves the draft to that email, and **Leave without an email** goes home with the draft kept in this browser. A guest who already gave an email is not asked again: a new link goes to that address and Home names it once. If the last link is too new to send another, the earlier one still works and Home says the same. **Save your progress** (`community-save`) is optional (**Skip for now** never comes back as a required step). **Publish** `POST`s `/api/rules` without a session (`userId` null, **private**) and sets httpOnly **`cr_rule_claim`**. Finishing changes to a Rule this browser published `PATCH`es that Rule while it is still unclaimed. If that update is refused, Finish publishes a new Rule. Finish clears the browser draft. Completed is **Done** with no login or email prompt; Print, PDF, and RULE.md work from that Rule. Signing in later on the same browser attaches `userId` (profile, invites, and later edits). **Send invitations** opens the invite login. After the link is followed in the same browser it sends the invitations and finishes. |
| **Signed-in** | React state in **`CreateFlowContext`**, mirrored to the same `create-flow-anonymous` key | **Save and exit** **PUT**s `/api/drafts/me`, clears the browser copy and opens Profile, which says **Your draft is saved** once. Fields stay open while it saves, so it saves again until what is stored is what is on the page, and only then clears the browser copy. A picture on its way up is waited for. A dialog opened meanwhile keeps the person on the step, since its words are saved nowhere yet. On a step opened from an edit it **PATCH**es the finished Rule and goes home. `edit-rule` itself has no exit in the header: its footer has **Cancel** and **Save changes**. If the save fails the person stays on the step and the browser copy is kept. If the account holds another draft, it asks **Replace the draft on your account?** first (see below). With sync off it goes home and keeps the browser copy. While the account's draft is on its way the step can be used: answers given meanwhile are laid over that draft and the person stays on the step. Until it has been read, **`create-flow-account-draft-unread`** holds the user id. **Save and exit** then reads the account's draft first and saves the two together, or saves nothing if it cannot be read, and **Publish** leaves it alone. Both take the answers and that key together at the press, never from before a wait: the draft can arrive during it. **Completed** is **Done**. **Publish** (`POST /api/rules`) stores the rule with **`userId`** and clears the saved draft **it was made from**: the save the page opened (`serverDraftRevision`) or one with the same answers ([`answersVersion`](../lib/create/finishedAnswers.ts)). A newer save and its files stay, because the answer can come minutes later, and so does a draft that has not been read here. A later save of the finished answers is not stored. `DELETE /api/drafts/me` without `?revision=` still deletes whatever is there. Saving an **edit** of a finished Rule (`PATCH`) deletes only the save that edit came from, and only once the Rule is saved. Any other draft on the account stays. **Sign out** is on profile, not in the create top nav. |

**Changes to a finished Rule** (a draft with `editingPublishedRuleId`) open on **`/create/edit-rule`** in any tab: [`useReopenedRuleEdit`](../app/(app)/create/hooks/useReopenedRuleEdit.ts) reads the account's draft and the Rule, and lays the changes over it. The changes can be read and edited at once in the tab that still holds the Rule, but its copy can be old, so **Save changes** stays off in every tab until the server has answered. A read that fails, or takes longer than 30 seconds, shows **Your Rule did not load** with **Try again**. Every press that would `PATCH` the Rule asks the server once more just before it, on any step: **Save changes**, **Save and exit** and the buttons on **`confirm-stakeholders`** share [`checkBeforeSave`](../app/(app)/create/hooks/useReopenedRuleEdit.ts). Without a clear answer that the Rule is theirs, nothing is sent and the account's draft stays. When the server says that the Rule is gone or is not theirs, nothing changes by itself: the person may have logged in with their other address. The message offers **Use them for a new Rule**, and only that press turns the changes into a new draft ([`draftFromClosedRule`](../lib/create/draftFromClosedRule.ts)), without the old Rule's files. The draft also keeps **`editingRuleVersion`**, a short mark of the title, description and document the edit was started from ([`publishedRuleVersion`](../lib/create/publishedRuleVersion.ts)). When the Rule reads differently now, the page says that a save replaces the newer version. A press that finds this out, or was waiting when it was found out, sends nothing: the person presses again. A version that changed once more is named once more. Recording an agreement and changing who can read the Rule do not count. The mark is no answer and is never part of the Rule. Drafts saved before it existed get no message. They take the version the server gives when they are opened, and are compared with that one from then on.

A save link carries a random **`draftSave`** id beside `?syncDraft=1`, and the browser that asked for it keeps the same id in **`create-flow-transfer-pending`**. Only when the two match does the browser's draft go into the account without being compared. Any other browser with a different draft keeps its own, and the account keeps its own. The browser that asked goes on to the last step reached there. Any other browser opens the page the link names.

**No save replaces another draft by itself.** `PUT /api/drafts/me` compares and writes under one lock ([`replacesAnotherDraft`](../lib/server/ruleDrafts.ts)). It refuses with 409 when the account's draft has different answers and is not the save named in `serverDraftRevision`, and it answers with that draft's save. **Save and exit** then asks. **Save this draft** sends the save it asked about, so a draft saved again in the meantime is asked about again. **Keep the saved draft**, **Close** and **Escape** leave the account's draft alone and keep the person on the step with their own draft in the browser. After a login link the browser names the save the link itself made, which the address carries as **`draftRevision`**. If another device has saved since, both drafts stay and Profile opens.

The link's own copy of the draft goes into the account when it is opened, unless the account already holds **another** draft ([`linkDraftOutcome`](../lib/server/loginLinkDraft.ts)). `/login/confirm` then asks with **Keep my draft** or **Use the draft from the link**. Loading that page only reads. Either button sends the save of the account's draft that was on screen, and [`verify`](../app/api/auth/magic-link/verify/route.ts) asks again, without spending the link or logging anyone in, if that draft was saved since. If that draft is gone, neither button saves anything: the page comes back and says that **Continue** saves the link's draft. **Keep my draft** logs in and opens Profile.

See the [API reference](api.md) for confirmation, guest claims and draft access.

---

## Known implementation gaps

- **Profile + drafts:** The profile page lists the server draft. **Continue** refetches that draft, asks before replacing a different browser draft, then writes that snapshot into anonymous `localStorage` (and core-value details) and opens `/create/{currentStep}`. **Create new custom Rule** and marketing **Create rule** open the first step with the draft on it. `SignedInDraftHydration` may `router.replace` to the saved step when it applies a server draft so the URL matches hydrated state, except on the first step. Remaining edge cases (e.g. template review routes) are handled when they surface in QA.
- **Inner “text/select shells”:** deferred until Create Community is stable; screens use **`CreateFlowStepShell`** only for Stage 1.

---

## Historical plans

- [docs/guides/backend-roadmap.md](guides/backend-roadmap.md) §12 — Frontend hook-up
- [docs/guides/backend-linear-tickets.md](guides/backend-linear-tickets.md) — Tickets 4, 5, 6, 17; profile/drafts — Ticket 15 / **CR-86**
