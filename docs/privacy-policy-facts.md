# Privacy policy facts

Numbers and hosting details the new privacy policy leaves in brackets.
Live `/privacy` stays behind `ENABLE_PRIVACY_POLICY` until university
counsel has read this text. Do not switch the route on from this file.

## How long things are kept

| What                                              | Period                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Where it is built                                                                                                             |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Login and save-progress links                     | Work for **60 minutes**. Unused rows, and any draft they carry, are deleted once expired. A daily job runs the delete, so they are gone **within 24 hours** of expiry.                                                                                                                                                                                                                                                                                                                                                             | `MAGIC_LINK_TTL_MS`, Cloudron scheduler `prune-expired`                                                                       |
| Email-change links                                | Same as login links: **60 minutes**, then gone within **24 hours**.                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `EMAIL_CHANGE_TTL_MS`                                                                                                         |
| Unused invitation tokens                          | The link stops granting access when it expires (**60 minutes**). The hash stays on the invitation so the person can request a new link from the expired page, and so the organizer can send it again. The daily job does not delete it while the Rule exists. When the Rule is deleted, the hash and the date stay for **30 days**, so that an old invitation can say the Rule was deleted. After that it says so no more, and the daily job deletes the hash **within 24 hours**, also for someone who still waits for their PDF. | `STAKEHOLDER_INVITE_TTL_MS`, `DELETED_RULE_INVITE_RETENTION_MS`, `lib/server/deletedRuleInvites.ts`                           |
| Workshop inquiries that do not lead to a workshop | **12 months**, then deleted.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `WORKSHOP_INQUIRY_RETENTION_MS`                                                                                               |
| Ask an organizer messages                         | **Not stored** on CommunityRule. They are emailed to MEDLab. MEDLab deletes mailbox copies after **12 months**.                                                                                                                                                                                                                                                                                                                                                                                                                    | Mail only                                                                                                                     |
| Unused accounts                                   | **Kept until the person deletes the account.** There is no unused-account timer at launch.                                                                                                                                                                                                                                                                                                                                                                                                                                         | —                                                                                                                             |
| Guest Rules and their logos                       | A Rule finished without logging in stays until **the browser that finished it deletes it**, or until the daily prune after **30 days**, when no claim cookie can still reach it. Its logo is deleted with it, unless another Rule, a draft or a working login link uses it. Uploads that none of these use are deleted after **one day**. Under the same condition, a logo that was replaced in a saved draft goes when the draft is finished or deleted, or **30 days** after its last save.                                      | `GUEST_RULE_CLAIM_MAX_AGE_MS`, `UNLINKED_UPLOAD_MAX_AGE_MS`, `REPLACED_UPLOAD_MAX_AGE_MS`, Cloudron scheduler `prune-expired` |
| Drafts in the browser                             | The browser keeps a draft for each account, in its own storage. It stays there until the person finishes it, saves it to the account, starts another, logs out or clears the site's data. **There is no timer.** Beside it the browser keeps the id of the account last logged in and a short code made from its email address, until that account logs out or another one logs in.                                                                                                                                                | `lib/create/draftAccount.ts`                                                                                                  |
| PDFs of deleted finished Rules                    | When a finished Rule with invited people is deleted, or the account it is in, each of them gets an email with a PDF of it attached and a link to it. **Each link works for 30 days from its own email.** We store the PDF until the last link has ended, and it is deleted **within 24 hours** after that. An email that has to be tried again makes this longer, so the storage time is **not** 30 days from the delete. A PDF whose email reached nobody has no link, and goes with the next daily run.                          | `DELETED_RULE_COPY_TTL_MS`, `lib/server/deletedRuleClaims.ts`, Cloudron scheduler `prune-expired`                             |
| Deleted finished Rules that people still wait for | The Rule, its pictures and the invited email addresses stay until the mail server has accepted the email to each person, **normally seconds**. The owner and the team cannot open it, only the people who still wait. An address the mail server refuses for **30 days** gets no more tries: that person loses access without a copy. While mail is down, or a PDF cannot be made, we keep trying and there is **no last date**.                                                                                                   | `lib/server/deletedRuleSender.ts`, Cloudron scheduler `follow-up-mail`                                                        |
| Deleted accounts                                  | The account, its email address, sessions, draft and Rules nobody was invited to are deleted **at once**. Finished Rules with invited people stay as in the two rows above, without a link to the deleted account. What is written in a Rule stays in its PDF.                                                                                                                                                                                                                                                                      | `lib/server/accountDeletion.ts`                                                                                               |
| Public Rules from the earlier site                | Copied once, when the new site took over the address, and **kept until someone asks to take one down**. We store the number in its link, its title and its text. Its author's name and address are not copied, and an email address written in the text is replaced. **A name written in the text stays.** After a removal only the number and the date of the removal stay, so that a later import leaves the Rule out.                                                                                                                                                 | `ArchivedRule`, `scripts/import-old-rules.ts`                                                                                 |
| Server logs (app logs and Cloudron request logs)  | **14 days.** Cloudron removes logs older than that. That is the shortest period the platform allows.                                                                                                                                                                                                                                                                                                                                                                                                                               | Cloudron log viewer                                                                                                           |
| Backups                                           | **30 days** (`30 daily` on the Cloudron backup site). Cloudron also keeps a pre-update snapshot for up to three extra weeks.                                                                                                                                                                                                                                                                                                                                                                                                       | Operator setting, see the runbook                                                                                             |
| Reply to a data request                           | **30 days**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Process, not an app timer                                                                                                     |

Invitation **lifetime while it still works** is a product decision, not
set here. At launch the invite token uses the same 60-minute window as
login.

## Cookies the site sets

The policy should name the same cookies as `/cookies`. All are httpOnly.
Loading a public page logged out sets none.

| Cookie                   | Set when                                                                                                                     | Lasts                                                  | Where it is built                         |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | ----------------------------------------- |
| `cr_session`             | Someone logs in                                                                                                              | 30 days, or until they log out                         | `lib/server/session.ts`                   |
| `cr_rule_claim`          | Someone finishes a Rule without logging in. It lets a later login attach the Rule, and Home and the finished page open it    | 30 days, or until they log out or delete their account | `lib/server/guestRuleClaim.ts`            |
| `cr_anon_pub`            | Someone finishes a Rule without logging in. A random code that keeps people on one network from sharing one publishing limit | 30 days                                                | `lib/server/anonymousPublish.ts`          |
| `cr_upload_grant`        | Someone adds a logo without logging in. It lets that browser show the logo and attach it to their Rule                       | 30 days                                                | `lib/server/uploads/uploadGrantCookie.ts` |
| `workshop_inquiry_admin` | The team opens the workshop messages page or the weekly counts page with its password                                        | 12 hours                                               | `lib/server/workshopInquiryAdmin.ts`      |

The workshop form keeps no answers in a cookie.

## Where it runs

Servers are in the **United States**. MEDLab operates them with
**Cloudron**: the app, the PostgreSQL database, mail, and file storage
on that host. Sign-in mail relays through Amazon SES.

## Who reads workshop inquiries

Only the people who answer them: MEDLab staff with the workshop inbox
and the operator page. Inquiries live in the `WorkshopInquiry` table
until the 12-month delete.

## Analytics

**Visit totals**, in our own database. We use no analytics program and no
outside service, and set no cookie. When a page opens, the browser sends our
own server the page's path, without anything after `?` or `#`, and the name of
the website the person came from, if any. The server adds one to a total and
keeps nothing else about the visit: no time, IP address, browser, device,
language or place. See `lib/server/visitCounts.ts`.

- **Pages** (`PageVisitCount`): one number for each page and day. Public pages
  (Home, Learn, articles, templates, use cases and the like) count under their
  address. The list is `publicPagePaths()` in `lib/publicPages.ts`, and the
  server checks it. Every other page counts under its kind: `/create/`,
  `/login/`, `/profile/`, `/email-change/` or `/other/`.
- **Pages that show a Rule** (`/r/`, `/rules/`, `/invite/`, `/archive/`) are not
  counted, and the browser sends nothing from them.
- **Outside sites** (`OutsideSiteCount`): one number for each website and week.
  Only its name, such as `example.org`, never the full address. A name can
  itself say something, for example when a group has its own website. After 100
  names in a week, new ones count as "Other".
- **Do Not Track.** A browser that sends this signal is not counted. The browser
  sends nothing, and the server checks again. Global Privacy Control, a
  different signal, is not checked.
- **Limits.** To stop false counts, the server keeps in memory how many visits
  each IP address sent in the current hour, without times or pages. That is
  cleared after an hour and never stored.
- **Server logs** are separate. Like any request, a visit leaves a line in
  Cloudron's request log for 14 days.

The totals are kept without an end date. Only the team can read them, with the
password for workshop messages.

Until this version went live the site used **Umami**, a second app on our own
server. It keeps one row for every page view, tied to a visitor code made from
the IP address and browser type. The app no longer sends it anything. What
happens to the rows it already has is not decided yet.

**Weekly totals**, in our own database. The `WeeklyCount` table has one row a
week with four numbers: Rules started, save links sent, Rules finished and, of
those, Rules with a first invitation sent within seven days. It holds no time,
address, account or Rule. The numbers stay when a Rule or an account is
deleted. Counting begins with the launch. See `lib/server/weeklyCounts.ts`.

- To count each event once, a finished Rule carries a yes/no mark that its
  first invitation has not been counted yet. No page or export shows it.
- When a new Rule gets its first answer, the browser sends an empty request
  without cookies. Browsers that ask not to be tracked send it too, because
  it says nothing about the person. The network address is used only for an
  hourly limit, in memory, and is not stored with the number.

## Product copy the build already matches

- **Login sent.** A login link works for **60 minutes**. The sent state
  and the login email both say so.
- **Offline.** Answers stay in this browser until the person reconnects.
  The offline notice already says that.

## After counsel, and after launch

- `/privacy` can show the new policy only after university counsel has
  read it, including the Colorado Open Records Act line, Terms, Cookies,
  the legal cards, and CC0 for cards and templates. Flipping
  `ENABLE_PRIVACY_POLICY=true` on production is that switch.
- An email to every account holder before a change to who can read Rules
  is after launch. Nothing about who can read Rules changes at launch.
