import { execFile } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";

const PROJECTS = ["chromium", "firefox", "webkit", "mobile"];

let folder: string;
beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), "snapshot-updater-"));
  // Stands in for Docker, so that no case here can start a container.
  const docker = path.join(folder, "docker");
  writeFileSync(
    docker,
    `#!/bin/sh\ntouch "${folder}/asked"\necho tcp://127.0.0.1:1\n`,
  );
  chmodSync(docker, 0o755);
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));

function update(name: string) {
  return new Promise<{ code: unknown; output: string }>((resolve) => {
    execFile(
      path.resolve("scripts/seed-snapshots.sh"),
      ["--update", name],
      {
        env: {
          ...process.env,
          PATH: `${folder}${path.delimiter}${process.env.PATH}`,
        },
        timeout: 20_000,
      },
      (err, stdout, stderr) =>
        resolve({ code: err?.code ?? 0, output: stdout + stderr }),
    );
  });
}

it.each(PROJECTS)(
  "refuses the Mac picture of the article in %s before it asks for Docker",
  async (project) => {
    const { code, output } = await update(`blog-post-mac-${project}.png`);
    expect(output).toContain("is taken on a Mac");
    expect(code).toBe(2);
    expect(existsSync(path.join(folder, "asked"))).toBe(false);
  },
);

it.each(PROJECTS)(
  "still accepts the Linux picture of the article in %s",
  async (project) => {
    const { code, output } = await update(`blog-post-${project}.png`);
    // A refused name ends with 2. Past that, the stand-in or a picture changed
    // in this checkout ends it with 1.
    expect(output).not.toContain("is taken on a Mac");
    expect(code).toBe(1);
  },
);

it("refuses a name it does not know", async () => {
  const { code, output } = await update("blog-posts-chromium.png");
  expect(output).toContain("Unknown reference image");
  expect(code).toBe(2);
});
