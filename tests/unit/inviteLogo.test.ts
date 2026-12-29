import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const { findStakeholder, claim, findUpload, sendMail, logError } = vi.hoisted(
  () => ({
    findStakeholder: vi.fn(),
    claim: vi.fn(),
    findUpload: vi.fn(),
    sendMail: vi.fn(),
    logError: vi.fn(),
  }),
);
vi.mock("../../lib/server/db", () => {
  const db = {
    $queryRaw: async () => [{ userId: "owner-1", deletingSince: null }],
    $transaction: (run: (_tx: unknown) => unknown) => run(db),
    ruleStakeholder: { findUnique: findStakeholder, updateMany: claim },
    upload: { findFirst: findUpload },
  };
  return { prisma: db };
});
vi.mock("nodemailer", () => ({
  default: { createTransport: () => ({ sendMail }) },
}));
vi.mock("../../lib/server/requestId", async (original) => ({
  ...(await original<typeof import("../../lib/server/requestId")>()),
  logRouteError: logError,
}));

import { sendMarkedInvite } from "../../lib/server/inviteSending";

const ID = "3f2b8c1e-5d4a-4b6c-8e7f-0a1b2c3d4e5f";
const BROKEN_ID = "9f2b8c1e-5d4a-4b6c-8e7f-0a1b2c3d4e5f";
const DRAWING_ID = "8f2b8c1e-5d4a-4b6c-8e7f-0a1b2c3d4e5f";
const HUGE_ID = "7f2b8c1e-5d4a-4b6c-8e7f-0a1b2c3d4e5f";
const LARGE_ID = "5f2b8c1e-5d4a-4b6c-8e7f-0a1b2c3d4e5f";
const GONE_ID = "6f2b8c1e-5d4a-4b6c-8e7f-0a1b2c3d4e5f";
let root = "";

beforeAll(async () => {
  root = await mkdtemp(path.join(tmpdir(), "invite-logo-"));
  vi.stubEnv("UPLOAD_ROOT", root);
  vi.stubEnv("CLOUDRON_MAIL_SMTP_SERVER", "127.0.0.1");
  vi.stubEnv("CLOUDRON_MAIL_SMTP_PORT", "2525");
  vi.stubEnv("SMTP_FROM", "CommunityRule <app@example.org>");
  await sharp({
    create: { width: 60, height: 20, channels: 3, background: "#123456" },
  })
    .webp()
    .toFile(path.join(root, `${ID}.webp`));
  await sharp({
    create: {
      width: 10_000,
      height: 5_100,
      channels: 3,
      background: "#123456",
    },
  })
    .jpeg()
    .toFile(path.join(root, `${LARGE_ID}.jpg`));
  await writeFile(path.join(root, `${BROKEN_ID}.webp`), "not a picture");
  await writeFile(
    path.join(root, `${DRAWING_ID}.png`),
    '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60"/></svg>',
  );
  // A real picture, padded past the limit.
  await writeFile(
    path.join(root, `${HUGE_ID}.png`),
    Buffer.concat([
      await sharp({
        create: { width: 60, height: 60, channels: 3, background: "#123456" },
      })
        .png()
        .toBuffer(),
      Buffer.alloc(5 * 1024 * 1024),
    ]),
  );
});
afterAll(async () => {
  vi.unstubAllEnvs();
  await rm(root, { recursive: true });
});
beforeEach(() => {
  sendMail.mockReset().mockResolvedValue(undefined);
  claim.mockReset().mockResolvedValue({ count: 1 });
  logError.mockReset();
  // As in the database: only an upload that belongs to this Rule is found.
  findUpload
    .mockReset()
    .mockImplementation(async ({ where }) =>
      where.ruleId === "rule-1" ? { id: where.id } : null,
    );
});

async function send(avatar: unknown, ruleId = "rule-1") {
  findStakeholder.mockReset().mockResolvedValue({
    rule: {
      id: ruleId,
      document: { communityAvatarUrl: avatar },
      agreementRecordedAt: null,
      agreementDate: null,
      agreementChanged: false,
    },
  });
  const outcome = await sendMarkedInvite({
    id: "st-1",
    ruleId,
    scope: "test",
    requestId: "req-1",
    mail: {
      to: "rosa@example.org",
      verifyUrl:
        "https://communityrule.example/api/invites/rule-stakeholder/verify?token=abc",
      origin: "https://communityrule.example",
      communityName: "Juniper Street Food Share",
      inviterEmail: "maya@example.org",
    },
  });
  expect(outcome).toBe("sent");
  return sendMail.mock.calls[0][0];
}

describe("the community's logo in an invitation", () => {
  it("travels inside the email, with no address to the private file", async () => {
    const mail = await send(`/api/uploads/${ID}`);
    expect(mail.attachments).toEqual([
      expect.objectContaining({
        cid: "community-logo",
        contentType: "image/png",
      }),
    ]);
    const { width, height, format } = await sharp(
      mail.attachments[0].content,
    ).metadata();
    expect([width, height, format]).toEqual([112, 112, "png"]);
    expect(mail.html).toContain('src="cid:community-logo"');
    expect(mail.html).not.toContain(">JS</div>");
    expect(`${mail.html}${mail.text}`).not.toContain("/api/uploads/");
  });

  it.each([
    ["there is none", undefined, "rule-1"],
    ["it belongs to another Rule", `/api/uploads/${ID}`, "rule-2"],
    ["it is an address elsewhere", "https://x.test/a.png", "rule-1"],
    ["the file is missing", `/api/uploads/${GONE_ID}`, "rule-1"],
    ["the file is no photo type", `/api/uploads/${DRAWING_ID}`, "rule-1"],
    ["the file is over 5 MB", `/api/uploads/${HUGE_ID}`, "rule-1"],
    ["its dimensions are over the limit", `/api/uploads/${LARGE_ID}`, "rule-1"],
  ])("gives way to the initials when %s", async (_why, avatar, ruleId) => {
    const mail = await send(avatar, ruleId);
    expect(mail.attachments).toBeUndefined();
    expect(mail.html).not.toContain("cid:");
    expect(mail.html).toContain(">JS</div>");
    expect(logError).not.toHaveBeenCalled();
  });

  it("does not stop the invitation when the file cannot be read", async () => {
    const mail = await send(`/api/uploads/${BROKEN_ID}`);
    expect(mail.attachments).toBeUndefined();
    expect(mail.html).toContain(">JS</div>");
    expect(logError).toHaveBeenCalledOnce();
  });
});
