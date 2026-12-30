import net, { type AddressInfo, type Socket } from "node:net";
import nodemailer from "nodemailer";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  checkDeletedRuleMailServer,
  mailTransport,
  sendDeletedRuleEmail,
  sendEmailChangeEmail,
} from "../../lib/server/mail";
import type { MailStep } from "../../lib/server/mailFailure";

const LIMITS = {
  dnsTimeout: 50,
  connectionTimeout: 150,
  greetingTimeout: 150,
  socketTimeout: 150,
};

/** Each test may stop at one limit only, so the other three are far away. */
function only(name: keyof typeof LIMITS) {
  const far = Object.fromEntries(
    Object.keys(LIMITS).map((key) => [key, 60_000]),
  ) as typeof LIMITS;
  return { ...far, [name]: LIMITS[name] };
}

const MAIL = {
  from: "app@example.com",
  to: "member@example.com",
  subject: "Hello",
  text: "Hello",
};

type Step = "nothing" | "greeting" | "data" | "message";

const open: { server: net.Server; sockets: Set<Socket> }[] = [];

/** A local mail server that says nothing more from the given step on. */
async function mailServer(silentFrom: Step | null) {
  const sockets = new Set<Socket>();
  const received: string[] = [];
  const server = net.createServer((socket) => {
    sockets.add(socket);
    socket.on("error", () => {});
    socket.on("close", () => sockets.delete(socket));
    if (silentFrom === "nothing") return;
    socket.write("220 local\r\n");
    let message: string | null = null;
    socket.on("data", (data) => {
      const said = data.toString();
      if (message !== null) {
        message += said;
        if (!message.endsWith("\r\n.\r\n")) return;
        received.push(message);
        message = null;
        if (silentFrom !== "message") socket.write("250 taken\r\n");
        return;
      }
      if (silentFrom === "greeting") return;
      if (said.startsWith("DATA") && silentFrom === "data") return;
      if (said.startsWith("DATA")) {
        message = "";
        socket.write("354 go on\r\n");
      } else if (said.startsWith("QUIT")) {
        socket.end("221 bye\r\n");
      } else {
        socket.write("250 ok\r\n");
      }
    });
  });
  open.push({ server, sockets });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address() as AddressInfo;
  return { address: `127.0.0.1:${port}`, port, received };
}

/** The app's own mails go to this server. */
function useMailServer(port: number) {
  vi.stubEnv("CLOUDRON_MAIL_SMTP_SERVER", "127.0.0.1");
  vi.stubEnv("CLOUDRON_MAIL_SMTP_PORT", String(port));
  vi.stubEnv("CLOUDRON_MAIL_SMTP_USERNAME", "");
  vi.stubEnv("CLOUDRON_MAIL_SMTP_PASSWORD", "");
}

afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  for (const { server, sockets } of open.splice(0)) {
    for (const socket of sockets) socket.destroy();
    await new Promise((done) => server.close(done));
  }
});

// Under the 30 seconds after which nodemailer gives up on a greeting by itself.
describe("mail time limits", { timeout: 5_000 }, () => {
  // Over TLS a connection counts as made only after the server has answered,
  // which is the one way to stay silent while connecting on this machine.
  it("gives up on a server that does not answer while connecting", async () => {
    const { address } = await mailServer("nothing");
    await expect(
      mailTransport(`smtps://${address}`, only("connectionTimeout")).sendMail(
        MAIL,
      ),
    ).rejects.toMatchObject({
      code: "ETIMEDOUT",
      message: "Connection timeout",
    });
  });

  it("gives up on a server that never greets", async () => {
    const { address } = await mailServer("nothing");
    await expect(
      mailTransport(`smtp://${address}`, only("greetingTimeout")).sendMail(
        MAIL,
      ),
    ).rejects.toMatchObject({
      code: "ETIMEDOUT",
      message: "Greeting never received",
    });
  });

  it.each(["greeting", "message"] as const)(
    "gives up on a server that goes silent after the %s",
    async (step) => {
      const { address, received } = await mailServer(step);
      await expect(
        mailTransport(`smtp://${address}`, only("socketTimeout")).sendMail(
          MAIL,
        ),
      ).rejects.toMatchObject({ code: "ETIMEDOUT", message: "Timeout" });
      expect(received).toHaveLength(step === "message" ? 1 : 0);
    },
  );

  it("sends every mail with the real limits", async () => {
    const { port, received } = await mailServer(null);
    useMailServer(port);
    const create = vi.spyOn(nodemailer, "createTransport");

    await sendEmailChangeEmail(
      MAIL.to,
      "http://127.0.0.1/verify",
      "http://127.0.0.1",
    );

    expect(received).toHaveLength(1);
    // What nodemailer took in, not what it was given: it drops some options.
    const { options } = create.mock.results[0].value.transporter;
    expect(options).toMatchObject({
      dnsTimeout: 1_000,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 30_000,
    });
  });
});

// The steps come from names in nodemailer's log. When an update renames one,
// every mail without an answer counts as one that never left.
describe("how far a mail got", { timeout: 5_000 }, () => {
  it.each([
    ["greeting", []],
    ["data", ["sending"]],
    ["message", ["sending", "handedOver"]],
    [null, ["sending", "handedOver"]],
  ] as const)(
    "is told when the server goes silent after: %s",
    async (step, told) => {
      const { address } = await mailServer(step);
      const steps: MailStep[] = [];
      const sending = mailTransport(
        `smtp://${address}`,
        only("socketTimeout"),
        (reached) => steps.push(reached),
      ).sendMail(MAIL);
      if (step) await expect(sending).rejects.toThrow("Timeout");
      else await sending;
      expect(steps).toEqual(told);
    },
  );
});

describe("the mail with the PDF of a deleted Rule", { timeout: 5_000 }, () => {
  it("allows a longer silence, tells its steps and carries the whole PDF", async () => {
    const { port, received } = await mailServer(null);
    useMailServer(port);
    const create = vi.spyOn(nodemailer, "createTransport");
    const steps: MailStep[] = [];
    // Part of a larger piece of memory, as Prisma may give it.
    const content = new TextEncoder()
      .encode("before%PDF-made-upafter")
      .subarray(6, 18);

    await checkDeletedRuleMailServer();
    await sendDeletedRuleEmail({
      to: MAIL.to,
      origin: "http://127.0.0.1",
      communityName: "Fern Hall",
      pdfUrl: "http://127.0.0.1/pdf",
      pdf: { filename: "fern-hall.pdf", content },
      onStep: (step) => steps.push(step),
    });

    expect(create).toHaveBeenCalledTimes(2);
    for (const { value } of create.mock.results) {
      expect(value.transporter.options).toMatchObject({
        dnsTimeout: 1_000,
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 60_000,
      });
    }
    expect(steps).toEqual(["sending", "handedOver"]);
    expect(received).toHaveLength(1);
    expect(received[0]).toContain(
      `\r\n\r\n${Buffer.from("%PDF-made-up").toString("base64")}\r\n`,
    );
  });

  it("carries a large PDF as one unbroken file", async () => {
    const { port, received } = await mailServer(null);
    useMailServer(port);
    const content = new Uint8Array(200_001).map((_, at) => (at * 31) % 251);

    await sendDeletedRuleEmail({
      to: MAIL.to,
      origin: "http://127.0.0.1",
      communityName: "Fern Hall",
      pdfUrl: "http://127.0.0.1/pdf",
      pdf: { filename: "fern-hall.pdf", content },
    });

    const lines = Buffer.from(content)
      .toString("base64")
      .match(/.{1,76}/g)!
      .join("\r\n");
    expect(received[0]!.includes(`\r\n\r\n${lines}\r\n--`)).toBe(true);
  });

  it("has its check fail without settings, except in development", async () => {
    useMailServer(0);
    vi.stubEnv("CLOUDRON_MAIL_SMTP_SERVER", "");
    vi.stubEnv("NODE_ENV", "production");
    await expect(checkDeletedRuleMailServer()).rejects.toThrow(
      "not configured",
    );
    vi.stubEnv("NODE_ENV", "development");
    await checkDeletedRuleMailServer();
  });
});
