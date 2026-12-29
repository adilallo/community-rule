import { randomUUID } from "node:crypto";
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import type { ReactElement } from "react";
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";

const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
const PEPPER = "test-pepper-16chars";
/** One browser: every cookie the server sets comes back with the next request. */
const jar = new Map<string, string>();

vi.mock("../../lib/server/db", async () => {
  const { PrismaClient } = await import("@prisma/client");
  return {
    prisma: new PrismaClient({
      datasourceUrl: process.env.TEST_DATABASE_URL?.trim() || undefined,
      log: [],
    }),
  };
});

vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({
    get: (name: string) =>
      jar.has(name) ? { name, value: jar.get(name) } : undefined,
    set: (name: string, value: string) => jar.set(name, value),
    delete: (name: string) => jar.delete(name),
  }),
}));

import InvitedPage from "../../app/(app)/invite/[ruleId]/page";
import SharedPage from "../../app/(marketing)/r/[shareSlug]/page";
import RulePage from "../../app/(marketing)/rules/[id]/page";
import {
  GET as OPEN_DRAFT,
  PUT as SAVE_DRAFT,
} from "../../app/api/drafts/me/route";
import { POST as ACCEPT_INVITATION } from "../../app/api/invites/rule-stakeholder/verify/route";
import { POST as PUBLISH } from "../../app/api/rules/route";
import { GET, PATCH } from "../../app/api/rules/[id]/route";
import { POST as DUPLICATE } from "../../app/api/rules/[id]/duplicate/route";
import { GET as EXPORT } from "../../app/api/rules/[id]/export/[format]/route";
import { POST as MAKE_COPY } from "../../app/api/rules/[id]/make-copy/route";
import { GET as OPEN_FILE } from "../../app/api/uploads/[id]/route";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import { deselectCoreValueInDraft } from "../../lib/create/coreValueChipFacet";
import { answersVersion } from "../../lib/create/finishedAnswers";
import { RULE_VISIBILITY, type RuleVisibility } from "../../lib/ruleVisibility";
import { prisma } from "../../lib/server/db";
import { hashSessionToken } from "../../lib/server/hash";
import { ruleExportToken } from "../../lib/server/ruleExportToken";
import {
  createSessionForUser,
  openFilesToInviteSession,
  setSessionCookie,
} from "../../lib/server/session";
import { pageMarkup } from "../utils/pageMarkup";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

const EXTRA_ID = "tools-first";
const EXTRA_NAME = "Loans";
const EXTRA_WORDS = "Lend the drill to nobody on Pine Street";

/**
 * Added sections of a value that was taken out again, and the files in them,
 * against stored rows and real files.
 * Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")(
  "Added sections of what is not in the Rule on Postgres",
  () => {
    type Person = { id: string; email: string };
    type Files = { kept: string; extra: string; logo: string };
    let owner: Person;
    let stranger: Person;
    let suffix: string;
    let title: string;
    let uploads: string;
    let files: Files;

    const send = (method: string, url: string, body?: unknown) =>
      new NextRequest(`https://x.test${url}`, {
        method,
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": randomUUID(),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    const byId = (id: string) => ({ params: Promise.resolve({ id }) });
    const readRule = (id: string) =>
      GET(send("GET", `/api/rules/${id}`), byId(id));
    const publish = (body: object) =>
      PUBLISH(
        send("POST", "/api/rules", { title, summary: null, ...body }),
        undefined,
      );
    const rows = () => prisma.publishedRule.findMany({ where: { title } });
    const filePath = (id: string) => path.join(uploads, `${id}.png`);

    async function open(id: string) {
      const res = await OPEN_FILE(send("GET", `/api/uploads/${id}`), byId(id));
      return res.status;
    }

    async function uploadedFile() {
      const id = randomUUID();
      writeFileSync(filePath(id), "picture");
      await prisma.upload.create({
        data: {
          id,
          mimeType: "image/png",
          byteLength: 7,
          purpose: "customMethodAttachment",
          userId: owner.id,
        },
      });
      return id;
    }

    const uploadedFiles = async (): Promise<Files> => ({
      kept: await uploadedFile(),
      extra: await uploadedFile(),
      logo: await uploadedFile(),
    });

    const picture = (file: string) => ({
      kind: "upload" as const,
      id: `b-${file}`,
      blockTitle: "Plan",
      fileName: "plan.png",
      assetUrl: `/api/uploads/${file}`,
    });
    const extraBlocks = (file: string) => [
      {
        kind: "text" as const,
        id: "b-words",
        blockTitle: EXTRA_NAME,
        placeholderText: EXTRA_WORDS,
      },
      picture(file),
    ];

    const clean = ({ kept, logo } = files): Prisma.JsonObject => ({
      sections: [
        { categoryName: "Values", entries: [{ title: "Ecology", body: "" }] },
      ],
      coreValues: [
        { chipId: "ecology", label: "Ecology", meaning: "", signals: "" },
      ],
      communityAvatarUrl: `/api/uploads/${logo}`,
      customMethodCardFieldBlocksById: { ecology: [picture(kept)] },
    });
    /** As the server stored it before it left such sections out. */
    const older = (named = files): Prisma.JsonObject => ({
      ...clean(named),
      customMethodCardFieldBlocksById: {
        ecology: [picture(named.kept)],
        [EXTRA_ID]: extraBlocks(named.extra),
      },
    });

    async function olderRule(
      visibility: RuleVisibility = RULE_VISIBILITY.private,
      uneditedCopy = true,
    ) {
      const { id } = await prisma.publishedRule.create({
        data: {
          userId: owner.id,
          title,
          document: older(),
          uneditedCopy,
          visibility,
          shareSlug: shareSlug(),
        },
      });
      await prisma.upload.updateMany({
        where: { id: { in: Object.values(files) } },
        data: { ruleId: id },
      });
      return id;
    }

    async function logInAs(person: Person) {
      jar.clear();
      const { token, expiresAt } = await createSessionForUser(person.id);
      await setSessionCookie(token, expiresAt);
    }

    async function openInvitation(ruleId: string) {
      const token = `invite-${randomUUID()}`;
      await prisma.ruleStakeholder.create({
        data: {
          ruleId,
          email: `reader-${suffix}@example.org`,
          inviteTokenHash: hashSessionToken(token, PEPPER),
          inviteExpiresAt: new Date(Date.now() + 60_000),
        },
      });
      jar.clear();
      const res = await ACCEPT_INVITATION(
        send("POST", `/api/invites/rule-stakeholder/verify?token=${token}`),
      );
      expect(res.headers.get("location")).toBe(
        `https://x.test/invite/${ruleId}`,
      );
    }

    const props = async (page: Promise<unknown>) =>
      JSON.stringify(((await page) as ReactElement).props);
    /** The page's HTML and what it hands to browser components. */
    const sent = async (page: Promise<unknown>) =>
      pageMarkup((await page) as ReactElement) + (await props(page));
    const shareSlug = () => `${suffix.slice(0, 4)}-${suffix.slice(4)}`;
    const sharedPage = () =>
      sent(SharedPage({ params: Promise.resolve({ shareSlug: shareSlug() }) }));
    const rulePage = (id: string) => sent(RulePage(byId(id)));
    // Its content is drawn by the browser, from these props.
    const invitedPage = (ruleId: string) =>
      props(
        InvitedPage({
          params: Promise.resolve({ ruleId }),
          searchParams: Promise.resolve({}),
        }),
      );

    function expectNothingExtra(output: string) {
      expect(output).toContain("Ecology");
      expect(output).not.toContain(EXTRA_ID);
      expect(output).not.toContain(EXTRA_NAME);
      expect(output).not.toContain(EXTRA_WORDS);
      expect(output).not.toContain(files.extra);
      // The section menu lists these, and is not in the HTML until it opens.
      const sections = output.matchAll(/"categoryName":"([^"]*)"/g);
      expect(
        [...sections]
          .map(([, name]) => name)
          .filter((name) => name !== "Values"),
      ).toEqual([]);
    }

    beforeEach(async () => {
      uploads = mkdtempSync(path.join(tmpdir(), "extra-sections-"));
      vi.stubEnv("UPLOAD_ROOT", uploads);
      vi.stubEnv("CLOUDRON_POSTGRESQL_URL", databaseUrl);
      vi.stubEnv("SESSION_SECRET", PEPPER);
      suffix = randomUUID().slice(0, 8);
      [owner, stranger] = ["owner", "stranger"].map((name) => ({
        id: `${name}-${suffix}`,
        email: `${name}-${suffix}@example.org`,
      }));
      title = `Tern Street Tool Library ${suffix}`;
      await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
        tx.user.createMany({ data: [owner, stranger] }),
      );
      await logInAs(owner);
      files = await uploadedFiles();
    });

    afterEach(async () => {
      await onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
        const mine = { user: { email: { contains: suffix } } };
        await tx.upload.deleteMany({ where: mine });
        await tx.publishedRule.deleteMany({ where: mine });
        await tx.user.deleteMany({ where: { email: { contains: suffix } } });
      });
      rmSync(uploads, { recursive: true, force: true });
      vi.unstubAllEnvs();
    });

    afterAll(() => prisma.$disconnect());

    describe.each([
      ["public", RULE_VISIBILITY.public_and_featured],
      ["shared by link", RULE_VISIBILITY.shared_by_link],
    ])("in an older Rule that is %s", (_name, visibility) => {
      describe.each([
        ["finished by its community", false],
        ["copied from another", true],
      ])("and was %s", (_origin, uneditedCopy) => {
        let id: string;

        const readers: Array<[string, () => Promise<void>, boolean]> = [
          ["a reader without a login", async () => jar.clear(), false],
          ["another account", () => logInAs(stranger), false],
          ["an opened invitation", () => openInvitation(id), true],
        ];

        beforeEach(async () => {
          id = await olderRule(visibility, uneditedCopy);
        });

        it.each(readers)(
          "are not sent to %s",
          async (_reader, become, isInvited) => {
            await become();
            expectNothingExtra(await sharedPage());
            const byItsId = await readRule(id);
            if (isInvited) {
              expectNothingExtra(await byItsId.text());
              expectNothingExtra(await invitedPage(id));
            } else if (visibility === RULE_VISIBILITY.public_and_featured) {
              expectNothingExtra(await byItsId.text());
              expectNothingExtra(await rulePage(id));
            } else {
              expect([401, 404]).toContain(byItsId.status);
            }
          },
        );

        it.each(readers)(
          "keep their file from %s, who still sees the others and the logo",
          async (_reader, become) => {
            await become();
            expect(await open(files.kept)).toBe(200);
            expect(await open(files.logo)).toBe(200);
            expect(await open(files.extra)).toBe(404);
          },
        );

        it.each(readers)(
          "leave the sections of a value in the Rule where %s sees them",
          async (_reader, become, isInvited) => {
            await become();
            const pages = [await sharedPage()];
            if (isInvited) pages.push(await invitedPage(id));
            else if (visibility === RULE_VISIBILITY.public_and_featured) {
              pages.push(await rulePage(id));
            }
            for (const page of pages) {
              expect(page).toContain(`/api/uploads/${files.kept}`);
            }
          },
        );

        it("are not sent to the owner, who can still open every file", async () => {
          const { rule } = await (await readRule(id)).json();
          expect(rule.document).toEqual(clean());
          for (const file of Object.values(files)) {
            expect(await open(file)).toBe(200);
          }
        });

        it.each(["md", "pdf"])("are not in its %s", async (format) => {
          const download = async () => {
            const res = await EXPORT(
              send(
                "GET",
                `/api/rules/${id}/export/${format}?t=${ruleExportToken(id, PEPPER, 0)}`,
              ),
              { params: Promise.resolve({ id, format }) },
            );
            expect(res.status).toBe(200);
            return Buffer.from(await res.arrayBuffer());
          };
          jar.clear();
          const file = await download();
          if (format === "md") expectNothingExtra(file.toString("utf8"));

          await prisma.publishedRule.update({
            where: { id },
            data: { document: clean() },
          });
          // A PDF carries the moment it was made, so only its size can be
          // compared.
          expect((await download()).length).toBe(file.length);
        });

        it("stay in the row, and their file on the disk", async () => {
          for (const [, become] of readers) {
            await become();
            await sharedPage();
            await open(files.extra);
          }
          expect((await rows())[0].document).toEqual(older());
          expect(existsSync(filePath(files.extra))).toBe(true);
        });
      });
    });

    it("keep their file from an invitation session that was given it with a copy", async () => {
      const invitedTo = await prisma.publishedRule.create({
        data: { userId: owner.id, title: `Source ${suffix}`, document: {} },
      });
      await openInvitation(invitedTo.id);
      await olderRule();
      await openFilesToInviteSession(Object.values(files));
      expect(await open(files.kept)).toBe(200);
      expect(await open(files.logo)).toBe(200);
      expect(await open(files.extra)).toBe(404);
    });

    it("are not stored when an old tab finishes with them, nor is their file linked", async () => {
      expect((await publish({ document: older() })).status).toBe(200);
      const [made] = await rows();
      expect(made.document).toEqual(clean());
      expect(
        await prisma.upload.findMany({
          select: { id: true },
          where: { ruleId: made.id },
          orderBy: { id: "asc" },
        }),
      ).toEqual([files.kept, files.logo].sort().map((id) => ({ id })));
      expect(await open(files.extra)).toBe(200);
      jar.clear();
      expect(await open(files.extra)).toBe(404);
    });

    it("leave the row when an old tab saves them again", async () => {
      const id = await olderRule(RULE_VISIBILITY.public_and_featured);
      const saved = await PATCH(
        send("PATCH", `/api/rules/${id}`, {
          title,
          summary: null,
          document: older(),
        }),
        byId(id),
      );
      expect(saved.status).toBe(200);
      const [row] = await rows();
      expect(row.document).toEqual(clean());
      expect(row.uneditedCopy).toBe(true);
      expect(await open(files.extra)).toBe(200);
      jar.clear();
      expect(await open(files.extra)).toBe(404);
    });

    it.each([
      ["an old tab", older],
      ["a new one", clean],
    ])(
      "do not make a second Rule when %s finishes the same one again",
      async (_tab, sent) => {
        const id = await olderRule();
        const res = await publish({ document: sent() });
        expect((await res.json()).rule.id).toBe(id);
        expect(await rows()).toHaveLength(1);
      },
    );

    it.each([
      ["the owner", false, 2],
      // Another community's copy does not take the logo along.
      ["an opened invitation", true, 1],
    ])(
      "are left out of a copy made by %s, which gets no file of theirs",
      async (_who, isInvited, count) => {
        const source = await olderRule();
        if (isInvited) await openInvitation(source);
        const copy = isInvited ? MAKE_COPY : DUPLICATE;
        const res = await copy(
          send("POST", `/api/rules/${source}/copy`, {
            title: `Copy ${suffix}`,
          }),
          byId(source),
        );
        expect(res.status).toBe(200);
        const { rule } = await res.json();
        const row = await prisma.publishedRule.findUniqueOrThrow({
          where: { id: rule.id },
          include: { uploads: true },
        });
        const made = row.uploads.map((file) => file.id);
        expect(made).toHaveLength(count);
        const text = JSON.stringify([row.document, rule.document]);
        for (const file of made) expect(text).toContain(file);
        expectNothingExtra(text);
        expect(readdirSync(uploads).sort()).toEqual(
          [...Object.values(files), ...made].map((id) => `${id}.png`).sort(),
        );
        if (isInvited) {
          const session = await prisma.session.findFirstOrThrow({
            where: { inviteRuleIds: { has: source } },
          });
          expect([...session.inviteFileIds].sort()).toEqual([...made].sort());
        }
        for (const file of made) expect(await open(file)).toBe(200);
        jar.clear();
        for (const file of made) expect(await open(file)).toBe(404);
      },
    );

    it("keep their file while the draft is written, and take it along at Finish", async () => {
      const { kept, extra } = files;
      const value = (id: string, label: string) => ({
        id,
        label,
        state: "selected" as const,
      });
      const answers: CreateFlowState = {
        title,
        currentStep: "confirm-stakeholders",
        selectedCoreValueIds: ["ecology", EXTRA_ID],
        coreValuesChipsSnapshot: [
          value("ecology", "Ecology"),
          value(EXTRA_ID, "Tools first"),
        ],
        customMethodCardFieldBlocksById: {
          ecology: [picture(kept)],
          [EXTRA_ID]: extraBlocks(extra),
        },
      };
      const state = {
        ...answers,
        ...deselectCoreValueInDraft(answers, EXTRA_ID, true).patch,
      };
      const saved = await SAVE_DRAFT(
        send("PUT", "/api/drafts/me", { payload: state }),
        undefined,
      );
      expect(saved.status).toBe(200);
      const { draft } = await (
        await OPEN_DRAFT(send("GET", "/api/drafts/me"), undefined)
      ).json();
      expect(draft.payload.customMethodCardFieldBlocksById).toEqual(
        answers.customMethodCardFieldBlocksById,
      );
      // The nightly cleanup passes over a file that is linked to a draft.
      expect(
        await prisma.upload.count({
          where: { id: extra, draftId: { not: null } },
        }),
      ).toBe(1);
      expect(await open(extra)).toBe(200);

      const built = buildPublishPayload(state);
      if (built.ok === false) throw new Error(built.error);
      const res = await publish({
        document: built.document,
        draft: { revision: draft.updatedAt, answers: answersVersion(state) },
      });
      expect(res.status).toBe(200);
      const [rule] = await rows();
      expect(
        await prisma.upload.findMany({
          select: { id: true, ruleId: true },
          where: { id: { in: [kept, extra] } },
        }),
      ).toEqual([{ id: kept, ruleId: rule.id }]);
      expect(existsSync(filePath(kept))).toBe(true);
      expect(existsSync(filePath(extra))).toBe(false);
    });
  },
);
