import { execFileSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { cpSync } from "node:fs";
import { request } from "node:http";
import { createServer } from "node:https";
import { createServer as createTcpServer } from "node:net";
import process from "node:process";

const host = "127.0.0.1";
const port = Number(process.env.E2E_PORT);
const standalone = ".next/standalone";
for (const path of ["public", ".next/static"]) {
  cpSync(path, `${standalone}/${path}`, { recursive: true });
}

// Keep both the one-day certificate and its private key in this process.
const pem = execFileSync(
  "openssl",
  [
    "req",
    "-x509",
    "-newkey",
    "rsa:2048",
    "-nodes",
    "-days",
    "1",
    "-subj",
    `/CN=${host}`,
    "-keyout",
    "-",
  ],
  { stdio: ["ignore", "pipe", "ignore"] },
);

// Next's standalone entry point only speaks HTTP. Terminate TLS here so the
// browser receives the application's actual security headers and cookies.
let appPort;
const server = createServer({ key: pem, cert: pem }, (req, res) => {
  if (!appPort) return res.writeHead(503).end();
  const upstream = request(
    {
      host,
      port: appPort,
      method: req.method,
      path: req.url,
      headers: {
        ...req.headers,
        host: `${host}:${port}`,
        "x-forwarded-host": `${host}:${port}`,
        "x-forwarded-port": String(port),
        "x-forwarded-proto": "https",
      },
    },
    (response) => {
      res.writeHead(response.statusCode, response.headers);
      response.on("error", () => res.destroy());
      response.pipe(res);
    },
  );
  upstream.on("error", () => {
    if (res.headersSent) res.destroy();
    else res.writeHead(502).end();
  });
  res.on("close", () => upstream.destroy());
  req.pipe(upstream);
});
server.listen(port, host);
await once(server, "listening");

// PORT=0 falls back to 3000 in server.js. Ask the OS for a free loopback port.
const reservation = createTcpServer();
reservation.listen(0, host);
await once(reservation, "listening");
appPort = reservation.address().port;
reservation.close();
await once(reservation, "close");

const app = spawn(process.execPath, [`${standalone}/server.js`], {
  env: {
    ...process.env,
    HOSTNAME: host,
    PORT: String(appPort),
    SESSION_SECRET: randomBytes(32).toString("hex"),
  },
  stdio: "inherit",
});
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => app.kill(signal));
}
app.once("exit", (code) => {
  server.close();
  server.closeAllConnections();
  process.exitCode = code ?? 1;
});
