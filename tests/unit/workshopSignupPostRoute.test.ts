import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const createMock = vi.fn();
const updateMock = vi.fn();
const sendInboxMock = vi.fn();
const sendConfirmationMock = vi.fn();
const isDatabaseConfiguredMock = vi.fn();

const findManyMock = vi.fn();
const rateLimitReleaseMock = vi.fn();

const rateLimitKeyMock = vi.hoisted(() =>
  vi.fn(
    (
      _key: string,
      _minIntervalMs: number,
    ): { ok: true } | { ok: false; retryAfterMs: number } => ({
      ok: true,
    }),
  ),
);

const rateLimitHitsMock = vi.hoisted(() =>
  vi.fn((): { ok: true } | { ok: false; retryAfterMs: number } => ({
    ok: true,
  })),
);

vi.mock("../../lib/server/db", () => ({
  prisma: {
    workshopInquiry: {
      create: (...args: unknown[]) => createMock(...args),
      update: (...args: unknown[]) => updateMock(...args),
      findMany: (...args: unknown[]) => findManyMock(...args),
    },
  },
}));

vi.mock("../../lib/server/mail", () => ({
  sendWorkshopInquiryNotification: (...args: unknown[]) =>
    sendInboxMock(...args),
  sendWorkshopInquiryConfirmation: (...args: unknown[]) =>
    sendConfirmationMock(...args),
}));

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
}));

vi.mock("../../lib/server/rateLimit", () => ({
  rateLimitKey: (key: string, minIntervalMs: number) =>
    rateLimitKeyMock(key, minIntervalMs),
  rateLimitRelease: (key: string) => rateLimitReleaseMock(key),
  rateLimitHits: () => rateLimitHitsMock(),
  rateLimitHitsConsume: () => ({ ok: true as const }),
  rateLimitHitsCheck: () => ({ ok: true as const }),
}));

import { GET, POST } from "../../app/api/workshop-signup/route";
import { WORKSHOP_SIGNUP_CAP_MESSAGE } from "../../lib/server/accountCaps";
import { retryPendingWorkshopInquiryMail } from "../../lib/server/workshopSignup";

const startedAt = Date.now() - 30_000;

function payload(overrides: Record<string, unknown> = {}) {
  return {
    challenges: ["big-change"],
    challengeOther: "",
    unspokenQuestion: "Who decides when we merge?",
    organizationName: "Northside Credit Union",
    organizationKind: "credit-union",
    memberCount: "under-1000",
    contactName: "Ada Lovelace",
    email: "Ada@Example.com",
    role: "board",
    sourcePage: "/workshops",
    sourceUrl: "https://communityrule.com/workshops",
    startedAt,
    company_website: "",
    ...overrides,
  };
}

/** The body a browser sends when the page's scripts have not run. */
function postForm(
  overrides: Record<string, string> = {},
  headers: Record<string, string> = {},
) {
  const { challenges, ...rest } = payload();
  const body = new URLSearchParams({
    ...Object.fromEntries(
      Object.entries(rest).map(([key, value]) => [key, String(value)]),
    ),
    challenges: String(challenges),
    ...overrides,
  });
  return POST(
    new NextRequest("http://0.0.0.0:3000/api/workshop-signup", {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        ...headers,
      },
      body: body.toString(),
    }),
    undefined,
  );
}

async function readForm(res: Response) {
  const doc = new DOMParser().parseFromString(await res.text(), "text/html");
  const form = doc.querySelector("form") as HTMLFormElement;
  return { doc, form, sent: new FormData(form) };
}

describe("POST /api/workshop-signup", () => {
  beforeEach(() => {
    createMock.mockReset();
    updateMock.mockReset();
    sendInboxMock.mockReset();
    sendConfirmationMock.mockReset();
    rateLimitKeyMock.mockReset();
    rateLimitReleaseMock.mockReset();
    rateLimitHitsMock.mockReset();
    rateLimitHitsMock.mockReturnValue({ ok: true });
    findManyMock.mockReset();
    findManyMock.mockResolvedValue([]);
    isDatabaseConfiguredMock.mockReset();
    createMock.mockResolvedValue({ id: "inq-1" });
    updateMock.mockResolvedValue({});
    sendInboxMock.mockResolvedValue(undefined);
    sendConfirmationMock.mockResolvedValue(undefined);
    rateLimitKeyMock.mockImplementation(() => ({ ok: true as const }));
    isDatabaseConfiguredMock.mockReturnValue(true);
    process.env.WORKSHOP_INQUIRY_TO = "workshops@example.com";
  });

  afterEach(() => {
    delete process.env.WORKSHOP_INQUIRY_TO;
    delete process.env.NEXT_PUBLIC_WORKSHOP_SCHEDULING_URL;
    vi.unstubAllEnvs();
  });

  it("saves the row, then emails the inbox, then confirms", async () => {
    const order: string[] = [];
    createMock.mockImplementation(async () => {
      order.push("save");
      return { id: "inq-1" };
    });
    sendInboxMock.mockImplementation(async () => {
      order.push("inbox");
    });
    sendConfirmationMock.mockImplementation(async () => {
      order.push("confirmation");
    });

    const res = await POST(
      new NextRequest("https://x.test/api/workshop-signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload()),
      }),
      undefined,
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ok: true,
      status: "sent",
      largeOrganization: false,
    });
    expect(order).toEqual(["save", "inbox", "confirmation"]);
    expect(createMock.mock.calls[0][0].data.email).toBe("ada@example.com");
    expect(createMock.mock.calls[0][0].data.routeSuggestion).toBe(
      "Send the one-page brief, then offer a call.",
    );
  });

  it("shows the confirmation and saves nothing when the honeypot is filled", async () => {
    const res = await POST(
      new NextRequest("https://x.test/api/workshop-signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(
          payload({ company_website: "https://spam.example" }),
        ),
      }),
      undefined,
    );
    expect(res.status).toBe(200);
    expect(createMock).not.toHaveBeenCalled();
    expect(sendInboxMock).not.toHaveBeenCalled();
  });

  it("shows the confirmation and saves nothing when the start time is missing", async () => {
    const res = await postForm({ startedAt: "" });
    expect(res.status).toBe(303);
    expect(createMock).not.toHaveBeenCalled();
    expect(sendInboxMock).not.toHaveBeenCalled();
  });

  describe("a form sent in its first four seconds", () => {
    const opened = Date.now();

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["Date"], now: opened + 3_999 });
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    const postJson = () =>
      POST(
        new NextRequest("https://x.test/api/workshop-signup", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload({ startedAt: opened })),
        }),
        undefined,
      );

    it("is refused, not called sent, and arrives on the second press", async () => {
      const early = await postJson();
      expect(early.status).toBe(429);
      expect(await early.json()).toMatchObject({
        ok: false,
        status: "rate_limited",
      });
      expect(createMock).not.toHaveBeenCalled();
      expect(sendConfirmationMock).not.toHaveBeenCalled();
      expect(rateLimitKeyMock).not.toHaveBeenCalled();

      vi.setSystemTime(opened + 4_000);
      const again = await postJson();
      expect(await again.json()).toMatchObject({ ok: true, status: "sent" });
      expect(createMock).toHaveBeenCalledTimes(1);
      expect(sendInboxMock).toHaveBeenCalledTimes(1);
      expect(sendConfirmationMock).toHaveBeenCalledTimes(1);
    });

    it("comes back filled in when scripts are off, and can be sent again", async () => {
      const early = await postForm({ startedAt: String(opened) });
      expect(early.status).toBe(429);
      expect(createMock).not.toHaveBeenCalled();
      const { doc, sent } = await readForm(early);
      expect(doc.querySelector('[role="alert"]')?.textContent).toContain(
        "Please wait a moment and try again. Your answers are still here.",
      );
      expect(sent.get("contactName")).toBe("Ada Lovelace");

      vi.setSystemTime(opened + 4_000);
      const again = await postForm(
        Object.fromEntries(
          [...sent.entries()].map(([key, value]) => [key, String(value)]),
        ),
      );
      expect(again.status).toBe(303);
      expect(createMock).toHaveBeenCalledTimes(1);
      expect(sendConfirmationMock).toHaveBeenCalledTimes(1);
    });

    it("stays quiet for a filled honeypot", async () => {
      const res = await postForm({
        startedAt: String(opened),
        company_website: "https://spam.example",
      });
      expect(res.status).toBe(303);
      expect(createMock).not.toHaveBeenCalled();
    });
  });

  it("returns the form errors and keeps the answers", async () => {
    const res = await POST(
      new NextRequest("https://x.test/api/workshop-signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(
          payload({ email: "not-an-email", organizationName: "Northside" }),
        ),
      }),
      undefined,
    );
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.status).toBe("invalid");
    expect(body.fieldErrors.email).toBe("invalid");
    expect(body.values.organizationName).toBe("Northside");
    expect(createMock).not.toHaveBeenCalled();
    expect(sendInboxMock).not.toHaveBeenCalled();
  });

  it("keeps the row and skips a thrown inbox email", async () => {
    sendInboxMock.mockRejectedValue(new Error("smtp down"));
    const res = await POST(
      new NextRequest("https://x.test/api/workshop-signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload({ memberCount: "1000-10000" })),
      }),
      undefined,
    );
    expect(res.status).toBe(200);
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(sendConfirmationMock).toHaveBeenCalledTimes(1);
    const body = await res.json();
    expect(body.largeOrganization).toBe(true);
    expect(JSON.stringify(body)).not.toMatch(/price|\$/);
  });

  it("sends nothing when the row cannot be saved", async () => {
    createMock.mockRejectedValue(new Error("db down"));
    const res = await POST(
      new NextRequest("https://x.test/api/workshop-signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload()),
      }),
      undefined,
    );
    expect(res.status).toBe(502);
    expect(sendInboxMock).not.toHaveBeenCalled();
    expect(sendConfirmationMock).not.toHaveBeenCalled();
  });

  it("lets someone try again at once after a failed save", async () => {
    createMock.mockRejectedValue(new Error("db down"));
    await postForm();
    expect(rateLimitReleaseMock).toHaveBeenCalledWith(
      "workshop-signup-email:ada@example.com",
    );
  });

  it("does not start the wait between messages when there is no database", async () => {
    isDatabaseConfiguredMock.mockReturnValue(false);
    const res = await postForm();
    expect(res.status).toBe(502);
    expect(rateLimitKeyMock).not.toHaveBeenCalled();
  });

  it("records the configured site as the source, not what the sender claims", async () => {
    vi.stubEnv("CLOUDRON_APP_ORIGIN", "https://staging.communityrule.info");
    const res = await postForm(
      { sourcePage: "/evil", sourceUrl: "https://evil.example/workshops" },
      { "x-forwarded-host": "evil.example" },
    );
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe(
      "https://staging.communityrule.info/workshops?signup=sent&band=standard#workshop-signup",
    );
    const { data } = createMock.mock.calls[0][0];
    expect(data.sourcePage).toBe("/workshops");
    expect(data.sourceUrl).toBe("https://staging.communityrule.info/workshops");
    expect(sendConfirmationMock.mock.calls[0][0]).toMatchObject({
      organizationName: "Northside Credit Union",
      origin: "https://staging.communityrule.info",
    });
  });

  it("confirms to an address in its plain form only", async () => {
    for (const email of ["<ada@example.com>", "ada@example.com,"]) {
      const res = await postForm({ email });
      expect(res.status).toBe(400);
      const { form } = await readForm(res);
      const field = form.querySelector('[name="email"]');
      expect(field?.getAttribute("aria-invalid")).toBe("true");
    }
    expect(createMock).not.toHaveBeenCalled();
    expect(sendConfirmationMock).not.toHaveBeenCalled();

    expect((await postForm({ email: " Ada@Example.com " })).status).toBe(303);
    expect(rateLimitKeyMock).toHaveBeenCalledExactlyOnceWith(
      "workshop-signup-email:ada@example.com",
      60_000,
    );
    expect(sendConfirmationMock).toHaveBeenCalledOnce();
  });

  it("answers an invalid plain form with the filled-in form and sets no cookie", async () => {
    const res = await postForm({ email: "not-an-email", challenges: "" });
    expect(res.status).toBe(400);
    expect(res.headers.get("content-type")).toContain("text/html");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("set-cookie")).toBeNull();
    expect(res.headers.get("location")).toBeNull();

    const { doc, sent } = await readForm(res);
    expect(sent.get("organizationName")).toBe("Northside Credit Union");
    expect(sent.get("unspokenQuestion")).toBe("Who decides when we merge?");
    expect(sent.get("organizationKind")).toBe("credit-union");
    expect(sent.get("memberCount")).toBe("under-1000");
    expect(sent.get("role")).toBe("board");
    expect(sent.get("email")).toBe("not-an-email");
    expect(sent.get("startedAt")).toBe(String(startedAt));
    expect(sent.get("company_website")).toBe("");

    const email = doc.getElementById("workshop-email");
    expect(email?.getAttribute("aria-invalid")).toBe("true");
    const described = email?.getAttribute("aria-describedby") ?? "";
    expect(doc.getElementById(described)?.textContent).toBeTruthy();
    const links = [...doc.querySelectorAll('[role="alert"] a')];
    expect(links).toHaveLength(2);
    for (const link of links) {
      const target = (link.getAttribute("href") ?? "").slice(1);
      expect(doc.getElementById(target)).not.toBeNull();
    }
  });

  it("the form it answers with can be fixed and sent", async () => {
    const { sent } = await readForm(await postForm({ email: "not-an-email" }));
    sent.set("email", "ada@example.com");
    const res = await postForm(
      Object.fromEntries(
        [...sent.entries()].map(([key, value]) => [key, String(value)]),
      ),
    );
    expect(res.status).toBe(303);
    expect(createMock.mock.calls[0][0].data.unspokenQuestion).toBe(
      "Who decides when we merge?",
    );
  });

  it("shows answers as text, never as markup", async () => {
    const hostile = `"><script>alert(1)</script></textarea><img src=x>`;
    const { doc, sent } = await readForm(
      await postForm({
        email: hostile,
        organizationName: hostile,
        unspokenQuestion: hostile,
      }),
    );
    expect(doc.querySelector("script, img")).toBeNull();
    expect(sent.get("organizationName")).toBe(hostile);
    expect(sent.get("unspokenQuestion")).toBe(hostile);
  });

  it("keeps a plain form's answers when it is sent too soon or cannot be saved", async () => {
    rateLimitKeyMock.mockReturnValueOnce({ ok: false, retryAfterMs: 1000 });
    const limited = await postForm();
    expect(limited.status).toBe(429);
    expect((await readForm(limited)).sent.get("contactName")).toBe(
      "Ada Lovelace",
    );

    createMock.mockRejectedValue(new Error("db down"));
    const failed = await postForm();
    expect(failed.status).toBe(502);
    const { doc, sent } = await readForm(failed);
    expect(sent.get("contactName")).toBe("Ada Lovelace");
    expect(doc.querySelector('[role="alert"]')?.textContent).toContain(
      "We could not send that. Try again in a moment.",
    );
    expect(sendConfirmationMock).not.toHaveBeenCalled();
  });

  it("refuses a body over 64 KB in either format", async () => {
    const big = "a".repeat(70 * 1024);
    expect((await postForm({ unspokenQuestion: big })).status).toBe(413);
    const json = await POST(
      new NextRequest("https://x.test/api/workshop-signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload({ unspokenQuestion: big })),
      }),
      undefined,
    );
    expect(json.status).toBe(413);
    expect(createMock).not.toHaveBeenCalled();
  });

  it("gives the hourly limit its own words, with and without scripts", async () => {
    rateLimitHitsMock.mockReturnValue({ ok: false, retryAfterMs: 1000 });
    const json = await POST(
      new NextRequest("https://x.test/api/workshop-signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload()),
      }),
      undefined,
    );
    expect(json.status).toBe(429);
    expect(await json.json()).toEqual({
      ok: false,
      status: "rate_limited",
      message: WORKSHOP_SIGNUP_CAP_MESSAGE,
    });
    expect(rateLimitReleaseMock).toHaveBeenCalledWith(
      "workshop-signup-email:ada@example.com",
    );

    const plain = await postForm();
    expect(plain.status).toBe(429);
    const { doc, sent } = await readForm(plain);
    const alert = doc.querySelector('[role="alert"]');
    expect(alert?.textContent).toBe(WORKSHOP_SIGNUP_CAP_MESSAGE);
    expect(
      doc
        .querySelector('button[type="submit"]')
        ?.getAttribute("aria-describedby"),
    ).toBe(alert?.id);
    expect(sent.get("contactName")).toBe("Ada Lovelace");
    expect(createMock).not.toHaveBeenCalled();
  });

  it("sends a reload of the answer page back to the form", async () => {
    const res = await GET(
      new NextRequest("https://x.test/api/workshop-signup"),
      undefined,
    );
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toMatch(/\/workshops#workshop-signup$/);
  });

  it("waits on the inbox note only when an inbox is set", async () => {
    await retryPendingWorkshopInquiryMail();
    expect(findManyMock.mock.calls[0][0].where.OR).toEqual([
      { inboxNotifiedAt: null },
      { confirmationSentAt: null },
    ]);
    delete process.env.WORKSHOP_INQUIRY_TO;
    await retryPendingWorkshopInquiryMail();
    expect(findManyMock.mock.calls[1][0].where.OR).toEqual([
      { confirmationSentAt: null },
    ]);
  });
});
