# Create rule flow (custom wizard) — canonical reference

Product/engineering reference for the **custom** “Create rule” experience: URL order, persistence, and entry points. **Canon wizard** alignment (docs, `[screenId]` routing, footer progress) shipped under **[CR-89](https://linear.app/community-rule/issue/CR-89/product-canon-custom-create-rule-wizard-routes-resume-progress-repo)** (**Done**). **Draft resume vs profile**, server hydration, and “new rule” vs **continue draft** are tracked with **[CR-86](https://linear.app/community-rule/issue/CR-86/backend-profile-dashboard-account-figma-profile)** (profile dashboard). See also [docs/guides/backend-linear-tickets.md](guides/backend-linear-tickets.md) **Ticket 17**.

---

## Product stages (Figma)

The Figma **Create Community** sequence is the **source of truth** for the first segment of the wizard. After **`review`**, the flow continues with **Create Custom CommunityRule** and **Review and complete** stages. The shipped URL sequence in [`FLOW_STEP_ORDER`](<../app/(app)/create/utils/flowSteps.ts>) **follows that trajectory**; stages are a **product** slice of that linear order, not separate routers today.

| Stage (Figma)                   | Purpose (summary)                                                                                                        | `CreateFlowStep` values (in order)                                                                                                                                         |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Create Community**            | Intro, naming, structure, context, size, optional setup questions, upload, save progress (email), then community review. | `informational` → `community-name` → `community-structure` → `community-context` → `community-size` → `setup-questions` → `community-upload` → `community-save` → `review` |
| **Create Custom CommunityRule** | Author the CommunityRule content and structure (core values + four card-stack categories).                               | `core-values` → `communication-methods` → `membership-methods` → `decision-approaches` → `conflict-management`                                                             |
| **Review and complete**         | Final card, invite members, finish, success.                                                                             | `final-review` → `confirm-stakeholders` → `completed`                                                                                                                      |

Treat these stages as the **canonical product sections** when adding chrome (e.g. stage headers, progress copy), breaking work across teams, or reusing flows in other surfaces. **Layout kind** is **not** encoded in the URL; it lives in [`CREATE_FLOW_SCREEN_REGISTRY`](<../app/(app)/create/utils/createFlowScreenRegistry.ts>) (Figma node id + `layoutKind` per step). Figma still names eight layout kinds: **informational**, **text**, **select**, **upload**, **review**, **card**, **right-rail**, **completed**. Question-and-options steps (**select**, **card**, **right-rail**) share [`CreateFlowTwoColumnSelectShell`](<../app/(app)/create/components/CreateFlowTwoColumnSelectShell.tsx>) and [`Selection`](../app/components/cards/Selection/) size variants (`s` chip, `m` tile, `l` row). `app/(app)/create/screens/` still mirrors the Figma kind names.

**Create from template:** Starting from a template skips size, kind, scale, maturity, and the six setup questions. The group enters only name, photo, and description. There is no recommendation engine on this path. **Customize** opens a dialog, then walks values and the four decks with the template’s cards first. **Use without changes** skips the dialog and decks and runs the name, description, and photo screens, then final review with the template’s cards. Identity is collected in the Customize dialog or on those three screens. Final review shows the name and description as text on every path. The pin is `pendingTemplateAction: { slug, mode }` on `CreateFlowState`.

---

## Step order and URLs

Order is defined in code by [`FLOW_STEP_ORDER`](<../app/(app)/create/utils/flowSteps.ts>) and the [`CreateFlowStep`](<../app/(app)/create/types.ts>) type. Wizard steps use a **single dynamic route**: [`app/(app)/create/[screenId]/page.tsx`](<../app/(app)/create/[screenId]/page.tsx>), which validates `screenId` and renders [`CreateFlowScreenView`](<../app/(app)/create/screens/CreateFlowScreenView.tsx>). Implementation files are grouped under [`app/(app)/create/screens/`](<../app/(app)/create/screens/>) by Figma **layout kind** (subfolders: informational, text, select, upload, review, card, right-rail, completed). **`/create`** redirects to the first step.

| Order | Figma stage                     | Step ID (`screenId`)    | Path                            |
| ----: | ------------------------------- | ----------------------- | ------------------------------- |
|     1 | Create Community                | `informational`         | `/create/informational`         |
|     2 | Create Community                | `community-name`        | `/create/community-name`        |
|     3 | Create Community                | `community-structure`   | `/create/community-structure`   |
|     4 | Create Community                | `community-context`     | `/create/community-context`     |
|     5 | Create Community                | `community-size`        | `/create/community-size`        |
|     6 | Create Community                | `setup-questions`       | `/create/setup-questions`       |
|     7 | Create Community                | `community-upload`      | `/create/community-upload`      |
|     8 | Create Community                | `community-save`        | `/create/community-save`        |
|     9 | Create Community (review frame) | `review`                | `/create/review`                |
|    10 | Create Custom CommunityRule     | `core-values`           | `/create/core-values`           |
|    11 | Create Custom CommunityRule     | `communication-methods` | `/create/communication-methods` |
|    12 | Create Custom CommunityRule     | `membership-methods`    | `/create/membership-methods`    |
|    13 | Create Custom CommunityRule     | `decision-approaches`   | `/create/decision-approaches`   |
|    14 | Create Custom CommunityRule     | `conflict-management`   | `/create/conflict-management`   |
|    15 | Review and complete             | `final-review`          | `/create/final-review`          |
|    16 | Review and complete             | `confirm-stakeholders`  | `/create/confirm-stakeholders`  |
|    17 | Review and complete             | `completed`             | `/create/completed`             |

**Primary entry:** marketing header **Create rule** and profile **Create new custom Rule** both call [`createRuleEntryPath`](<../app/(app)/create/utils/createRuleEntry.ts>) and resume the browser draft at its last step. They do **not** clear storage or `DELETE /api/drafts/me` (see [`Top.container.tsx`](../app/components/navigation/Top/Top.container.tsx) and [`ProfilePageClient.tsx`](<../app/(app)/profile/ProfilePageClient.tsx>)).

Active step for chrome and navigation is resolved from the pathname via [`parseCreateFlowScreenFromPathname`](<../app/(app)/create/utils/flowSteps.ts>) inside [`useCreateFlowNavigation`](<../app/(app)/create/hooks/useCreateFlowNavigation.ts>).

### Custom-rule facet catalog and `/create` path helpers (CR-92)

**[`CUSTOM_RULE_FACETS`](../lib/create/customRuleFacets.ts)** is the single table for template category keys, `CreateFlowStep`, footer confirm bindings, `selected*` / strip keys, and the four `GET /api/create-flow/methods?section=` ids. Update that module (and related tests) when adding or renaming a custom-rule facet instead of scattering new switches across `applyTemplatePrefill`, `customRuleConfirmFooterSteps`, `buildFinalReviewCategories`, `stripCustomRuleSelectionFields`, etc.

**[`createFlowPaths`](<../app/(app)/create/utils/createFlowPaths.ts>)** centralises `/create/{step}` builders and shared constants (`CREATE_ROUTES`, `syncDraft` helpers). Prefer these over raw string literals in layout, hooks, and redirects.

Wizard step → React screen rendering lives in [`createFlowScreenComponents.tsx`](<../app/(app)/create/screens/createFlowScreenComponents.tsx>) (`renderCreateFlowScreen`), paired with [`CREATE_FLOW_SCREEN_REGISTRY`](<../app/(app)/create/utils/createFlowScreenRegistry.ts>) for Figma/layout metadata.

### Stakeholder emails (`confirm-stakeholders`)

The step persists **`stakeholderEmails`** on `CreateFlowState` (validated on `PUT /api/drafts/me`). On **first publish** (`POST /api/rules`) **with a session**, the server records [`RuleStakeholder`](../prisma/schema.prisma) rows and emails each address a one-time link to [`GET /api/invites/rule-stakeholder/verify`](../app/api/invites/rule-stakeholder/verify/route.ts). Guests can still publish; invites are skipped until they sign in. Opening the link creates or signs in the account for that email and redirects to the public rule; the rule also appears on the invitee’s **profile** with **view** access (not manage). **After publish**, owners manage invites from **`/create/edit-rule`** via **Manage Stakeholders**, which opens **`/create/confirm-stakeholders?reviewReturn=edit-rule&manageStakeholders=1`** (same screen layout as the pre-publish step, backed by [`GET` / `POST` `DELETE` / resend](../app/api/rules/[id]/stakeholders/route.ts)). **`PATCH /api/rules/[id]`** still does not read stakeholder emails from the wizard draft. Saving that edit also does **not** `DELETE /api/drafts/me` — the account's in-progress draft stays unless it is the draft being published (`POST /api/rules`).

### Fresh start vs continue draft (signed-in + sync)

**Established pattern:** **Create rule** in the header, on Home, and on Profile resumes the draft in the browser. It never wipes that draft or `DELETE`s `/api/drafts/me`. Starting over is the confirmed Delete on a Profile Draft card (or a later template-replace confirm). Both guests and signed-in people can **publish** (guests get an unlisted public `/rules/{id}` with no owner). The header reads **Exit** until Save your progress is done (a signed-in session); signed-in users see **Save and exit** from `community-save` onward and on `edit-rule`. Completed is **Exit** for everyone. No screen from the first step to the finished Rule requires a login or an email. Login is asked only when someone chooses it: Save your progress, Send invitations, Share, or Log in. Signed-in users may **PUT** `/api/drafts/me` when `NEXT_PUBLIC_ENABLE_BACKEND_SYNC=true`.

- **Create rule entry:** call [`createRuleEntryPath`](<../app/(app)/create/utils/createRuleEntry.ts>) and `router.push` that path. Do **not** call `prepareFreshCreateFlowEntry`.
- **Continue saved draft** (profile): do **not** call `prepareFreshCreateFlowEntry`. If the browser already holds a **different** draft, ask before replacing it (`replaceDraft` on profile). Keep `create-flow-anonymous` and the core-value details key unchanged when they keep the browser draft. After they confirm — or when the browser is empty / already holds this saved draft — write the server snapshot Profile already loaded into those keys (see [`ProfilePageClient`](<../app/(app)/profile/ProfilePageClient.tsx>) `handleContinueDraft`), then navigate to **`/create/{savedStep}`**. The wizard reads that snapshot on mount, including when backend sync is off. Do not clear those keys and wait for a second fetch.
- **Confirmed wipe:** [`prepareFreshCreateFlowEntry`](<../app/(app)/create/utils/prepareFreshCreateFlowEntry.ts>) still clears **`create-flow-anonymous`** and, when sync is on, **`DELETE`s `/api/drafts/me`**. Use it only after the person agrees to start over, including when they confirm replacing a draft with a template.

Call sites for **`createRuleEntryPath`**: [`Top.container.tsx`](../app/components/navigation/Top/Top.container.tsx) (Create rule), Home hero, About, and profile **Create new custom Rule** ([`ProfilePageClient.tsx`](<../app/(app)/profile/ProfilePageClient.tsx>)). Template catalog clicks do **not** wipe a draft; **Use without changes** / **Customize** ask first, then apply from an empty seed.

---

## Auxiliary route (not a wizard step or Figma stage)

| Path                             | Purpose                                                                                                                                                                                                                                       |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/create/review-template/[slug]` | Template preview in the create shell; uses the same layout/footer chrome as other create pages but **is not** part of `FLOW_STEP_ORDER` **or** the three Figma stages above.                                                                  |
| `/create/templates`              | In-flow template catalog after review **Create from template**. Same create chrome (Back, Exit until Save your progress is done); cards link to `/create/review-template/[slug]?fromFlow=1`. Marketing `/templates` stays the public catalog. |

From that page, **Customize** opens a dialog for name, optional logo, description (“What does your community do?”), and optional city or region. Continue prefills the template’s cards and values (via [`buildTemplateCustomizePrefill`](../lib/create/applyTemplatePrefill.ts) plus catalog copy from [`templatePresetDetailsFromPrefill`](../lib/create/applyTemplatePrefill.ts)), pins `pendingTemplateAction: { slug, mode: "customize" }`, and routes to **`/create/core-values`**. Size, kind, scale, maturity, and setup questions are skipped. The decks show the template’s cards first, then the rest of the deck, with no RECOMMENDED tag, no seven-card cut, and no engine call (`templateDeck` in [`deckRecommend.ts`](../lib/create/deckRecommend.ts)). Confirm on each deck walks communication → membership → decisions → conflict → final review. Back from values returns to template review; Back from named final review returns to the conflict deck.

**Exit on template preview.** Direct catalog / marketing entry (`/create/review-template/[slug]` without `?fromFlow=1`) has nothing to save — top-nav **Exit** clears client state and goes home, with no save-progress modal and no leave confirm. In-flow (`?fromFlow=1`) still has community progress, so Exit keeps the usual save / leave-confirm path.

**Use without changes** skips the dialog, seeds the template’s cards (chip ids from [`templateChips.json`](../data/templates/templateChips.json) plus `state.sections` titles), pins `pendingTemplateAction: { slug, mode: "useWithoutChanges" }`, and routes to **`/create/community-name`**. From there Continue walks description (`community-context`, with optional city or region) then photo (`community-upload`), then **`/create/final-review`**. Direct catalog entry clears leftover identity so those screens start empty. In-flow keeps the community answers already given so the screens are pre-filled. Back from name returns to template review; Back from final review returns to the photo screen. Continue on final review waits for a name, then opens **Invite your members** with no login. **Finish without inviting** publishes and shows the finished Rule. **Send invitations** while logged out opens **Log in to invite your members** and returns here after the link is followed. Guests can publish without signing in (`POST /api/rules` with `userId` null); stakeholder invites are sent only when a session exists. Every card that reads the group’s share uses three quarters (`LAUNCH_SUPERMAJORITY_SHARE`); final review does not ask for a share.

**The pin stays for the rest of the wizard** so decks skip the engine and Back knows the path. If a leftover pin lands on `/create/review`, [`CommunityReviewScreen`](<../app/(app)/create/screens/review/CommunityReviewScreen.tsx>) `replace`s to `core-values` (Customize) or `community-name` (Use without changes).

- **Customize** — dialog, then values and the four decks, then final review with the dialog’s Community name filled in as text. Add chips on final review open that template deck or the template values; Confirm returns to final review (`?reviewReturn=final-review`).
- **Use without changes (direct)** — home Popular templates, `/templates` without `fromFlow`, or a pasted review-template URL. Identity is collected on the name, description, and photo screens. Back from name returns to template review.
- **Use without changes (in-flow)** — `/create/review` → `/create/templates` → template. Community identity is already collected and pre-fills those three screens. Back from name still returns to template review.

**Direct entry vs in-flow template pick.** The same `/create/review-template/[slug]` URL is reached from two different origins. **Direct** picks (home Popular templates, `/templates`) do not wipe a draft on click. **Use without changes** and **Customize** ask before replacing a draft, then seed from the template. Direct entry drops a leftover logo and setup answers. **In-flow** picks (`/create/templates?fromFlow=1`) keep the community name, description, place, and photo already given. A hydration latch stops a saved server draft from overwriting the template after apply.

| Origin                                                                                                                                     | Click-site behavior                                | URL the user lands on                       |
| ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------- | ------------------------------------------- |
| Home marketing "Popular templates" ([`RuleStack.container.tsx`](../app/components/sections/RuleStack/RuleStack.container.tsx))             | navigate only; apply asks before replacing a draft | `/create/review-template/[slug]`            |
| `/templates` index ([`TemplatesPageClient.tsx`](<../app/(marketing)/templates/TemplatesPageClient.tsx>)) visited directly / via pasted URL | `fromFlow` absent → navigate only                  | `/create/review-template/[slug]`            |
| In-flow: `/create/review` footer "Create from template" → `/create/templates` → template click                                             | no fresh-entry prep; cards are `?fromFlow=1` links | `/create/review-template/[slug]?fromFlow=1` |

Only one `?fromFlow=1` marker exists on template-review URLs. In-flow catalog clicks on `/create/templates` always include it so **Use without changes** can keep in-flow identity instead of clearing it. Profile **Create from template** uses marketing `/templates` without that marker, so a saved draft is not treated as this community’s name. Templates on `/templates` and `/create/templates` show in curated order with no RECOMMENDED tag; facet scoring is unused.

**Resume from profile** remains explicit-only: **Continue** writes the loaded server draft into the browser after asking when a different browser draft would be replaced, then opens `/create/{step}`. There is no automatic “pick template from marketing → silently merge server draft” path.

**Final-review Rule category chips** are derived from `CreateFlowState` via [`buildFinalReviewCategoriesFromState`](../lib/create/buildFinalReviewCategories.ts): for the Customize / plain custom-rule path it resolves `selected{Communication,Membership,DecisionApproach,ConflictManagement}MethodIds` against the curated method presets in `messages/en/create/customRule/*.json`, and `buildCoreValuesForDocument` supplies the `Values` row from `coreValuesChipsSnapshot` + `selectedCoreValueIds`. For the Use-without-changes path the template body lives in `state.sections`; the helper renders `categoryName` + entry titles directly, and preset ids from the chip file keep chips editable. The demo chips shipped in `finalReview.json` remain the fallback only when nothing in state resolves to any chip (e.g. direct navigation for development).

---

## Persistence and exit

| Mode          | Where progress lives                             | Save & Exit / publish                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Anonymous** | `localStorage` key **`create-flow-anonymous`**   | Header is **Exit**. **Save your progress** (`community-save`) is optional (**Skip for now** never comes back as a required step). **Publish** `POST`s `/api/rules` without a session (`userId` null) and sets httpOnly **`cr_rule_claim`**. Finishing changes to a Rule this browser published `PATCH`es that Rule while it is still unclaimed. If that update is refused, Finish publishes a new Rule. Completed is **Exit** with no login or email prompt; Print, PDF, and RULE.md work from that Rule. Signing in later on the same browser attaches `userId` (profile, invites, and later edits). **Send invitations** opens the invite login and returns to Invite your members after the link is followed. |
| **Signed-in** | In-memory React state in **`CreateFlowContext`** | **Save and exit** from **`community-save`** onward (and `edit-rule`) may **PUT** `/api/drafts/me` when sync is on. **Completed** is **Exit**. **Publish** (`POST /api/rules`) stores the rule with **`userId`** and then **`DELETE`s `/api/drafts/me`**. Saving an **edit** of a finished Rule (`PATCH`) leaves that saved draft in place. **Sign out** is on profile, not in the create top nav.                                                                                                                                                                                                                                                                                                                |

Details and edge cases (conflict confirm, banners, `?syncDraft=1`) match **Ticket 4**, **Ticket 5**, and [`docs/guides/backend-roadmap.md`](guides/backend-roadmap.md) §12.

---

## Known implementation gaps

- **Profile + drafts (CR-86):** The profile page lists the server draft. **Continue** asks before replacing a different browser draft, then writes the loaded server snapshot into anonymous `localStorage` (and core-value details) and opens `/create/{currentStep}`. **Create new custom Rule** and marketing **Create rule** resume the browser draft via **`createRuleEntryPath`** and do not delete the server draft. `SignedInDraftHydration` may `router.replace` to the saved step when it applies a server draft so the URL matches hydrated state. Remaining edge cases (e.g. template review routes) are handled when they surface in QA.
- **Inner “text/select shells”:** deferred until Create Community is stable; screens use **`CreateFlowStepShell`** only for Stage 1.

---

## Related docs

- [docs/guides/backend-roadmap.md](guides/backend-roadmap.md) §12 — Frontend hook-up
- [docs/guides/backend-linear-tickets.md](guides/backend-linear-tickets.md) — Tickets 4, 5, 6, 17; profile/drafts — Ticket 15 / **CR-86**
