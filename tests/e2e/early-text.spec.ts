import { expect, test, type ElementHandle, type Page } from "@playwright/test";

const DRAFT_KEY = "create-flow-anonymous";
const INVITE = "/create/confirm-stakeholders";
const steps = [
  {
    path: "/create/community-name",
    typed: { "Community name": ["title", "River Repair Club"] },
  },
  {
    path: "/create/community-context",
    typed: { "Community description": ["communityContext", "We mend bikes."] },
  },
  {
    path: "/create/community-save",
    typed: { "Email address": ["communitySaveEmail", "ana@example.org"] },
  },
] as const;

const box = (page: Page, name: string) =>
  page.getByRole("textbox", { name, exact: true });
const saved = (page: Page) =>
  page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? "{}"),
    DRAFT_KEY,
  );

/** The script files a wizard page needs and another page in the same layout does not. */
async function stepOnlyScripts(page: Page, path: string) {
  const scripts = async (url: string) =>
    new Set(
      (await (await page.request.get(url)).text()).match(
        /static\/chunks\/[^"\\?]+\.js/g,
      ),
    );
  const other = await scripts("/create/review-template/none");
  const files = [...(await scripts(path))].filter((file) => !other.has(file));
  expect(files).not.toHaveLength(0);
  return files;
}

/**
 * Holds the page's scripts back until `type` is done, and the files in `late`
 * for a second longer.
 */
async function openAndType(
  page: Page,
  path: string,
  type: () => Promise<void>,
  late: string[] = [],
) {
  let release = () => {};
  const typed = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/_next/static/**/*.js*", async (route) => {
    await typed;
    const url = decodeURIComponent(route.request().url());
    if (late.some((file) => url.includes(file))) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    await route.continue();
  });
  await page.goto(path, { waitUntil: "commit" });
  // Autofocus can land between `fill`'s focus and its text, which then goes to
  // the wrong box. WebKit may not focus the box on the name and Invite steps
  // before the scripts arrive, so a test for a second box there must retry.
  if (path !== "/create/community-name" && path !== INVITE) {
    await expect(page.locator("[autofocus]")).toBeFocused();
  }
  await type();
  const loaded = page.waitForLoadState("networkidle");
  release();
  await loaded;
}

for (const { path, typed } of steps) {
  const boxes = Object.entries(typed);

  test(`${path} keeps text typed before its scripts arrive`, async ({
    page,
  }) => {
    await openAndType(page, path, async () => {
      for (const [name, [, text]] of boxes) await box(page, name).fill(text);
    });
    for (const [name, [field, text]] of boxes) {
      await expect(box(page, name)).toHaveValue(text);
      await expect.poll(async () => (await saved(page))[field]).toBe(text);
    }
  });

  test(`${path} keeps early text when the step's own scripts come last`, async ({
    page,
  }) => {
    const late = await stepOnlyScripts(page, path);
    const [name, [field, text]] = boxes[boxes.length - 1];
    let drawnByServer: ElementHandle | null = null;
    await openAndType(
      page,
      path,
      async () => {
        await box(page, name).fill(text);
        drawnByServer = await box(page, name).elementHandle();
      },
      late,
    );
    await expect(box(page, name)).toHaveValue(text);
    await expect.poll(async () => (await saved(page))[field]).toBe(text);
    expect(await drawnByServer!.evaluate((el) => el.isConnected)).toBe(true);
  });

  test(`${path} puts early text over the stored answer only`, async ({
    page,
  }) => {
    const [name, [field, text]] = boxes[boxes.length - 1];
    const stored = {
      title: "Fern Street Garden",
      communityContext: "We grow food together.",
      communityLocation: "York",
      communitySaveEmail: "maya@example.org",
    };
    await page.addInitScript(
      ([key, value]) => localStorage.setItem(key, value),
      [DRAFT_KEY, JSON.stringify(stored)],
    );
    await openAndType(page, path, () => box(page, name).fill(text));
    await expect(box(page, name)).toHaveValue(text);
    for (const [other, [otherField]] of boxes.slice(0, -1)) {
      await expect(box(page, other)).toHaveValue(stored[otherField]);
    }
    await expect
      .poll(() => saved(page))
      .toMatchObject({ ...stored, [field]: text });
  });
}

test("the place step keeps early words and searches for them", async ({
  page,
}) => {
  const label = "Leeds, United Kingdom";
  await page.route("**/api/places/search", (route) =>
    route.fulfill({
      json: {
        places: [
          {
            id: 2644688,
            label,
            name: "Leeds",
            county: null,
            state: null,
            country: "United Kingdom",
          },
        ],
      },
    }),
  );
  const field = box(page, "Where is your community based?");
  await openAndType(page, "/create/community-place", () => field.fill("Lee"));
  await expect(field).toHaveValue("Lee");
  await page.getByRole("button", { name: label }).click();
  await expect.poll(async () => (await saved(page)).communityLocation).toBe(
    label,
  );
});

test("Confirm description takes early text along", async ({ page }) => {
  await openAndType(page, "/create/community-context", () =>
    box(page, "Community description").fill("We mend bikes."),
  );
  await page.getByRole("button", { name: "Confirm description" }).click();
  await page.waitForURL(/\/create\/(?!community-context)/);
  expect((await saved(page)).communityContext).toBe("We mend bikes.");
});

for (const width of [390, 1280]) {
  test(`Invite keeps a message typed early at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const message = page
      .getByLabel("Message to everyone")
      .filter({ visible: true });
    await openAndType(page, INVITE, () =>
      expect(async () => {
        await message.fill("We meet on Sunday.");
        await expect(message).toHaveValue("We meet on Sunday.", {
          timeout: 500,
        });
      }).toPass(),
    );
    await expect(message).toHaveValue("We meet on Sunday.");
    await expect
      .poll(async () => (await saved(page)).inviteMessage)
      .toBe("We meet on Sunday.");
  });
}

const inviteBox = (page: Page) => box(page, "Add people by email");

for (const last of [false, true]) {
  test(`Invite keeps an address typed before ${
    last ? "the step's own scripts, which come last" : "its scripts arrive"
  }`, async ({ page }) => {
    const invited = ["rosa@example.org", "dev@example.org"];
    await page.addInitScript(
      ([key, value]) => localStorage.setItem(key, value),
      [
        DRAFT_KEY,
        JSON.stringify({
          title: "Fern Street Garden",
          stakeholderEmails: invited,
        }),
      ],
    );
    await openAndType(
      page,
      INVITE,
      () => inviteBox(page).fill("ana@example.org"),
      last ? await stepOnlyScripts(page, INVITE) : [],
    );
    await expect(inviteBox(page)).toHaveValue("ana@example.org");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    for (const email of [...invited, "ana@example.org"]) {
      await expect(page.getByText(email, { exact: true })).toBeVisible();
    }
    expect((await saved(page)).stakeholderEmails).toEqual([
      "ana@example.org",
      ...invited,
    ]);
  });
}
