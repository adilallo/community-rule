import net, { type AddressInfo, type Socket } from "node:net";
import nodemailer from "nodemailer";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mailTransport, sendEmailChangeEmail } from "../../lib/server/mail";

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

type Step = "nothing" | "greeting" | "message";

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
    vi.stubEnv("CLOUDRON_MAIL_SMTP_SERVER", "127.0.0.1");
    vi.stubEnv("CLOUDRON_MAIL_SMTP_PORT", String(port));
    vi.stubEnv("CLOUDRON_MAIL_SMTP_USERNAME", "");
    vi.stubEnv("CLOUDRON_MAIL_SMTP_PASSWORD", "");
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
