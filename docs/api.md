# API reference

Each row corresponds to one [route handler](../app/api/). Brackets mark path
parameters. Use same-origin requests. Send JSON bodies as `application/json`
unless the row specifies a form or file. Bodyless actions need no JSON.
Check the status and content type before reading a response. A download can
return a JSON error, and an email link can redirect to an error page.

**Session** means a logged-in user. **Admin** means a session with an address
listed in `RULE_ADMIN_EMAILS`. **Owner** means the logged-in Rule owner.
An **invitation session** comes from opening an invitation. It reads and copies
the Rules opened that way, and gets a signed-out visitor's answer elsewhere.
A **guest claim** belongs to the browser that published an unclaimed Rule. It
grants only the access described below.
**Shown account** means the request can name the account its page shows, by its
id in `X-Shown-Account`, and then applies only to that account. When another
account is logged in, nothing is read or saved and no limit is counted (409,
`other_account`). When nobody is logged in, the answer is 401. A request
without the header is answered as the row says.

| Methods | Path | Access and action | Response |
| --- | --- | --- | --- |
| GET | `/api/auth/session` | Anyone can check their own session. | JSON with user and pending claims, or `user: null`. An invitation session adds `invitedEmail`. |
| POST | `/api/auth/magic-link/request` | Anyone can request a login link by email. An account's draft goes along only to that account's own address. | JSON acknowledgement. |
| GET, POST | `/api/auth/magic-link/verify` | Link token. GET opens `/login/confirm`. POST confirms sign-in and can ask how to reconcile drafts. | Redirect. Successful confirmation sets a login cookie. |
| POST | `/api/auth/logout` | Clear this browser's session and guest claim cookies. The guest claim cookie stays when nobody is logged in and the request names no account. `X-Shown-Account` can hold the id of the account the page shows. If another account is logged in, nothing changes (409, `other_account`). | JSON acknowledgement. |
| GET, POST | `/api/auth/guest-claims` | Session. List the pending guest Rules: those of the login link and those this browser holds. Choose `attach` or `decline` for the Rules in `ruleIds`; others stay pending. Shown account on POST. | JSON list or claimed count. |
| PUT | `/api/auth/guest-claims` | This browser. List its finished Rules that are in no account. With a session, they are pending again. Shown account. | JSON list. |
| POST | `/api/user/email-change/request` | Session. Request a link at the new address. `X-Shown-Account` holds the id of the account the page shows. If it is missing or another account is logged in, nothing is sent (409, `other_account`). | JSON acknowledgement. |
| GET, POST | `/api/user/email-change/verify` | Link token. GET opens `/email-change/confirm`. POST applies the address change. | Redirect. |
| DELETE | `/api/user/me` | Session. Delete the account and clear cookies. `X-Shown-Account` holds the id of the account the page shows. If it is missing or another account is logged in, nothing is deleted (409, `other_account`). | JSON acknowledgement. |
| GET, PUT, DELETE | `/api/drafts/me` | Session. Shown account. Read, save or remove your draft. PUT refuses to replace another draft (409, `details.anotherDraft`) unless `serverDraftRevision` in the payload names it. Supply `?revision=` on DELETE to protect a newer save. | JSON draft or null, save result or deletion acknowledgement. |
| POST | `/api/uploads` | Shown account. Multipart `file` and `purpose`. Guests can send `communityAvatar` with Content-Length. A session also allows `customMethodAttachment`. Files that are not on a finished Rule can take up 100 MB per account. An upload beyond that is refused (409, `details.reason` is `noRoom`). | JSON file metadata. The server attempts to set a guest grant cookie. |
| GET | `/api/uploads/[id]` | Depends on the linked Rule, draft or upload grant. See below. | File bytes with the stored content type. PDFs download as attachments. |
| GET | `/api/create-flow/methods` | Public. Supply `section` for methods or core values. | JSON catalog. |
| POST | `/api/places/search` | Public. Send the typed `text`, 2 to 200 characters. It is in the body and not logged. | JSON with up to four `places`. When names fit equally well, places in the United States come first, then larger ones. For a name without a state or country, the list always holds the largest match outside the United States when that is the largest of all: if it is among the four already it keeps its place, otherwise it takes the fourth. From four letters on, the largest match is chosen among exact names if there are any. An empty list means no match. A 503 means the search failed or no list was loaded. |
| POST | `/api/create-flow/started` | Anyone. The browser sends it, empty and without cookies, when a new Rule gets its first answer. Adds one to that week's total. Limited per network and for the whole site. | 204. |
| POST | `/api/visits` | Anyone. The browser sends `path`, and as `from` the name of the website the person came from, without cookies. Adds one to the page's total for the day and the website's for the week. The server decides which names it keeps. Nothing is counted with `DNT: 1`, for a page that shows a Rule, or over the limits. | 204, counted or not. |
| GET | `/api/templates` | Public. Repeat `facet.<group>=<value>` to rank templates. | JSON templates and optional scores. |
| GET | `/api/templates/[slug]` | Public. Read one template. | JSON template with composition. |
| POST | `/api/use-cases/[slug]/duplicate` | Session. Copy an available example Rule, once a minute per person. Supply the new title and, if there is one, the logo. | JSON copy summary. |
| POST | `/api/team-rule/duplicate` | Session. Copy the team's Rule as Home shows it, once a minute per person. Supply the new title and, if there is one, the logo. | JSON copy with document. |
| GET, POST | `/api/rules` | Public GET lists featured Rules. Shown account on POST. Guests can publish with a browser claim. A guest's `finishId` (64 hex characters, secret) makes a repeated publish find the Rule the first one saved. `finishPressedAt`, the browser's time of the press in milliseconds, must come with it and is later for every new press. A repeated publish updates that Rule only while nobody changed, agreed or claimed it and only with a later press than the one that saved it. Otherwise the Rule comes back as it is with `kept: true`, and a claimed one gives 409. The same press sent again with the same answers changes nothing and gives the first answer again. A file in a value or an agreement that is not there gives 422 `file_missing` with its address in `details.missingFiles`, and nothing is saved. Signed-in publishers can also invite readers. | JSON list or publication result. |
| GET | `/api/rules/in-this-browser` | Public. The Rule finished last in this browser while nobody is logged in. 503 when it cannot be looked up. | JSON `ruleId`, or null when there is none. |
| GET | `/api/rules/me` | Session. List owned Rules and those linked to the account as a stakeholder. | JSON list with roles. |
| GET, PATCH, DELETE | `/api/rules/[id]` | GET follows Rule visibility below. Only the owner or guest claimant can edit or delete. A PATCH names a missing file as a POST to `/api/rules` does. | JSON Rule with owner-only email field, or write result. |
| PATCH | `/api/rules/[id]/agreement` | Owner, guest claimant or admin. Record when and how the community agreed. | JSON agreement. |
| POST | `/api/rules/[id]/duplicate` | Owner. Duplicate your Rule. | JSON copy summary. |
| POST | `/api/rules/[id]/make-copy` | Non-owner linked by stakeholder user ID, also from an invitation session. Supply the new title and, if there is one, the logo as `communityAvatarUrl`, the address its upload returned. A logo that can no longer be used does not stop the copy. | JSON copy with document. `logoRemoved: true` if it was made without the logo. |
| GET | `/api/rules/[id]/export/[format]` | Owner, admin or valid export token in `t`. Reading alone does not grant export access. | PDF (`pdf`) or Markdown (`md`) attachment. |
| GET, PATCH | `/api/rules/[id]/share` | Owner or admin can read settings. Owner can make private or share by link. Only admins can set public and featured. | JSON share settings. |
| GET, POST | `/api/rules/[id]/stakeholders` | Owner. List readers or invite a reader by email. | JSON reader list or invitation result. |
| DELETE | `/api/rules/[id]/stakeholders/[stakeholderId]` | Owner. Remove a reader. | JSON acknowledgement. |
| POST | `/api/rules/[id]/stakeholders/[stakeholderId]/resend` | Owner. Resend an invitation. | JSON acknowledgement. |
| GET, POST | `/api/invites/rule-stakeholder/verify` | Invitation token. GET opens `/invite/confirm` for a pending invitation. POST accepts it. A different signed-in account blocks acceptance. | Redirect. Keeps a matching login or creates an invitation session on acceptance. |
| POST | `/api/invites/rule-stakeholder/resend` | Request renewal with the expired invitation token and matching email. | JSON acknowledgement, with `ruleDeleted` when the invitation's Rule was deleted. |
| POST | `/api/organizer-inquiry` | Public organizer contact form. | JSON acknowledgement. |
| GET, POST | `/api/workshop-signup` | Public. GET returns to the workshop form. POST accepts JSON or form data. | GET redirects. POST returns JSON for JSON requests, a redirect on form success or HTML for form problems. |
| GET | `/api/workshop-inquiries/export` | Signed workshop admin cookie after unlock. | CSV attachment. |
| POST | `/api/workshop-inquiries/purge` | Bearer `WORKSHOP_INQUIRY_PURGE_TOKEN`. Retry pending workshop mail and purge expired inquiries. | JSON counts. |
| GET, POST | `/api/web-vitals` | Admin GET reads metrics or external storage status. Public POST submits a metric. | JSON including storage mode. |
| GET | `/api/health` | Public. Check process and database status. Only `connected` passes deployment. | JSON with `ok` and `database`. See the [runbook](guides/ops-runbook.md#health-check). |
| GET | `/api/ops/rule-counts` | Admin or bearer `OPS_PRUNE_TOKEN`. | JSON aggregate counts. |
| POST | `/api/ops/prune` | Bearer `OPS_PRUNE_TOKEN`. Retry pending workshop mail and prune expired records, stale unclaimed guest Rules and unused uploads with their files. An upload whose file cannot be deleted stays for the next run. Without `UPLOAD_ROOT` or its folder it keeps the guest Rules and uploads, does the rest and answers `500`. | JSON counts. |

## Email confirmation

Opening a valid, pending link checks the token without spending it. The
confirmation page submits a POST. The [token reader](../lib/server/oneTimeLinkToken.ts)
accepts the query token or a POST form or JSON token. A successful POST
redirects with 303. Keep links, tokens and cookies out of logs and reports.

## Rule and file visibility

- A private Rule allows the owner, a matching invited email or linked user,
  the guest claimant and named admins. Privileged reads of nonpublic Rules
  are logged. An inaccessible Rule can return 404. In an invitation session it
  returns 401 whether or not the Rule exists. A lookup that fails returns 500,
  so a 404 always means deleted or not readable.
- Sharing a private Rule by link requires `communityAgreed: true`. Anyone
  with the current `/r/[shareSlug]` link can read it there. The Rule API
  lookup by ID grants no extra access for link sharing. Only
  `public_and_featured` Rules appear in the public list.
- Both upload routes need `UPLOAD_ROOT`. A file attached to a Rule follows
  its read policy, including link access for a shared-by-link Rule when
  someone has the file URL. Only the owner can still read a file that the
  Rule no longer shows. Draft files require the draft owner. Unattached
  files require the uploader's account or a signed-out browser with the
  grant. An invitation session also reads the files of a copy it made, though
  not the copy itself. Denied reads return 404.
- A login link that carries a guest's draft also carries the files in it that
  the asking browser uploaded. The account that opens the link becomes their
  owner, in any browser, and the asking browser's grant no longer opens them.

See [Rule visibility](../lib/ruleVisibility.ts), [share permissions](../lib/server/ruleShare.ts)
and [file reads](../app/api/uploads/[id]/route.ts) for the checks behind these distinctions.
