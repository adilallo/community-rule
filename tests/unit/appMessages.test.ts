import path from "node:path";
import { describe, expect, it } from "vitest";
import appMessages from "../../messages/en/app";
import createFlowMessages from "../../messages/en/createFlow";
import messages from "../../messages/en/index";
import { browserFiles, routeFiles, withImports } from "../utils/sourceFiles";
import { setsIn, wordsAt, wordsRead } from "../utils/wordsRead";

const CREATE_FLOW = "app/(app)/create/";
const LAYOUT = "app/(app)/layout.tsx";
const files = routeFiles("app/(app)");
const createFlowFiles = files.filter((file) => file.startsWith(CREATE_FLOW));
const otherFiles = files.filter((file) => !file.startsWith(CREATE_FLOW));

const missingFrom = (bundle: object, read: Map<string, string[]>) =>
  [...read].filter(
    ([key]) =>
      JSON.stringify(wordsAt(bundle, key)) !==
      JSON.stringify(wordsAt(messages, key)),
  );

const unreadIn = (bundle: object, read: Map<string, string[]>) =>
  setsIn(bundle).filter(
    (set) => ![...read.keys()].some((key) => `${key}.`.startsWith(`${set}.`)),
  );

describe("the words of the create flow", () => {
  const read = wordsRead(createFlowFiles);

  it("include all that its screens read", () => {
    expect(missingFrom(createFlowMessages, read)).toEqual([]);
    expect(read.size).toBeGreaterThan(200);
  });

  it("leave out what other pages read", () => {
    const { create: _all, ...rest } = createFlowMessages;
    expect(unreadIn(rest, read)).toEqual([]);
  });

  it("are all it loads, also in a step that loads later", () => {
    const loaded = withImports(browserFiles([LAYOUT, ...createFlowFiles])).map(
      ({ fileName }) => path.relative(process.cwd(), fileName),
    );
    expect(loaded).toEqual(
      expect.arrayContaining([
        "messages/en/createFlow.ts",
        `${CREATE_FLOW}screens/completed/CompletedScreen.tsx`,
      ]),
    );
    expect(loaded).not.toContain("messages/en/index.ts");
  });
});

describe("the words sent with every other page of the app", () => {
  const read = wordsRead(otherFiles);

  it("cover Log in, the links from mails, Profile and the error pages", () => {
    expect(otherFiles).toEqual(
      expect.arrayContaining(
        [
          "layout.tsx",
          "error.tsx",
          "not-found.tsx",
          "login/page.tsx",
          "login/confirm/page.tsx",
          "email-change/confirm/page.tsx",
          "invite/confirm/page.tsx",
          "invite/expired/page.tsx",
          "invite/[ruleId]/page.tsx",
          "profile/page.tsx",
          "profile/error.tsx",
        ].map((file) => `app/(app)/${file}`),
      ),
    );
  });

  it("include all that those pages read", () => {
    expect(missingFrom(appMessages, read)).toEqual([]);
    expect(read.size).toBeGreaterThan(30);
  });

  it("leave out what none of them reads", () => {
    expect(unreadIn(appMessages, read)).toEqual([]);
  });

  it.each(otherFiles.filter((file) => file.endsWith("/page.tsx")))(
    "are not in the scripts of %s a second time",
    (page) => {
      expect(browserFiles([LAYOUT, page])).not.toContain(
        "messages/en/index.ts",
      );
    },
  );
});
