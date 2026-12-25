import net from "node:net";
import type { AddressInfo } from "node:net";
import nodemailer from "nodemailer";
import { afterEach, describe, expect, it } from "vitest";
import { mailFailure } from "../../lib/server/mailFailure";

type Answers = { greeting?: string; from?: string; to?: string; end?: string };

/** Reads the real mail library's errors, since their shape is what we judge. */
async function failureFor(answers: Answers): Promise<string> {
  const server = net.createServer((socket) => {
    let inBody = false;
    let rest = "";
    const say = (line: string) => socket.write(`${line}\r\n`);
    socket.on("error", () => {});
    say(answers.greeting ?? "220 ready");
    socket.on("data", (chunk) => {
      const lines = (rest + chunk.toString()).split("\r\n");
      rest = lines.pop() ?? "";
      for (const line of lines) {
        if (inBody) {
          if (line !== ".") continue;
          inBody = false;
          say(answers.end ?? "250 ok");
        } else if (line.startsWith("MAIL")) say(answers.from ?? "250 ok");
        else if (line.startsWith("RCPT")) say(answers.to ?? "250 ok");
        else if (line === "DATA") {
          inBody = true;
          say("354 go on");
        } else say("250 ok");
      }
    });
  });
  servers.push(server);
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address() as AddressInfo;
  return send(port);
}

async function send(port: number): Promise<string> {
  try {
    await nodemailer
      .createTransport({ host: "127.0.0.1", port, ignoreTLS: true })
      .sendMail({
        from: "rule@example.org",
        to: "rosa@example.org",
        subject: "Your copy",
        text: "Attached.",
      });
  } catch (err) {
    return mailFailure(err);
  }
  return "sent";
}

const servers: net.Server[] = [];
afterEach(() => {
  for (const server of servers.splice(0)) server.close();
});

describe("mailFailure", () => {
  it.each([
    "550 no such user here",
    "550 5.1.1 user unknown",
    "551 user not local",
    "553 mailbox name not allowed",
    "550 5.2.1 mailbox closed",
  ])("takes %s as an address that is refused", async (to) => {
    expect(await failureFor({ to })).toBe("refused");
  });

  it.each([
    "450 try again later",
    "452 4.2.2 mailbox full",
    "552 5.2.2 mailbox full",
    "550 5.7.1 blocked by policy",
    "554 5.7.1 looks like spam",
  ])("does not blame the address for %s", async (to) => {
    expect(await failureFor({ to })).toBe("unclear");
  });

  it("does not blame the address when the sender or the message is refused", async () => {
    expect(await failureFor({ from: "550 5.1.0 sender refused" })).toBe(
      "unclear",
    );
    expect(await failureFor({ end: "550 5.1.1 not taken" })).toBe("unclear");
  });

  it("takes a server that is closed or cannot be reached as mail being down", async () => {
    expect(await failureFor({ greeting: "421 come back later" })).toBe("down");
    const closed = net.createServer();
    await new Promise<void>((done) => closed.listen(0, "127.0.0.1", done));
    const { port } = closed.address() as AddressInfo;
    await new Promise((done) => closed.close(done));
    expect(await send(port)).toBe("down");
  });

  it("takes mail that is not set up as down", () => {
    expect(
      mailFailure(new Error("CLOUDRON_MAIL_SMTP_* is not configured")),
    ).toBe("down");
    expect(mailFailure("odd")).toBe("down");
  });

  it("knows a mail that was taken", async () => {
    expect(await failureFor({})).toBe("sent");
  });
});
