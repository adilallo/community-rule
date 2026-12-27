import { defineConfig, devices } from "@playwright/test";

// CI can still supply its own HTTP server. Only trust the temporary certificate
// when Playwright owns the local HTTPS listener.
const local = !process.env.BASE_URL && !process.env.CI;
// Fixture opt-ins are read by test workers, independently of webServer.env.
const managedEnv = {
  CLOUDRON_POSTGRESQL_URL: "",
  TEST_DATABASE_URL: "",
  DATABASE_URL: "",
  SESSION_SECRET: "",
  E2E_SERVER_LOG: "",
  CLOUDRON_MAIL_SMTP_SERVER: "",
};
if (local) Object.assign(process.env, managedEnv);

const port = Number(process.env.E2E_PORT ?? 3619);
if (local && (!Number.isInteger(port) || port < 1 || port > 65535)) {
  throw new Error("E2E_PORT must be a valid port");
}

function pageSwitch(name: "E2E_PRESS" | "E2E_KIT") {
  const value = process.env[name] ?? "false";
  if (value !== "true" && value !== "false") {
    throw new Error(`${name} must be true or false`);
  }
  return value;
}

const press = pageSwitch("E2E_PRESS");
const baseURL =
  process.env.BASE_URL ||
  (local ? `https://127.0.0.1:${port}` : "http://127.0.0.1:3010");

export default defineConfig({
  testDir: "tests",
  testMatch: [
    "tests/e2e/**/*.spec.{js,ts}",
    "tests/e2e/**/*.test.{js,ts}",
    "tests/accessibility/**/*.spec.{js,ts}",
  ],
  timeout: 60_000,
  updateSnapshots: "none",
  expect: {
    timeout: 10_000,
    toHaveScreenshot: {
      animations: "disabled",
      maxDiffPixelRatio: 0.03, // Increased to 3% to handle WebKit height differences
      maxDiffPixels: 50000, // Increased to handle WebKit height variations (1-2px height diff × width)
    },
  },
  fullyParallel: !process.env.CI, // Disable parallel execution in CI to reduce server load
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  workers: process.env.CI ? 2 : undefined, // Reduce workers in CI to prevent server overload
  use: {
    baseURL,
    ignoreHTTPSErrors: local,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    // Deterministic rendering defaults to eliminate environment drift
    colorScheme: "light",
    viewport: { width: 1280, height: 800 },
    timezoneId: "UTC", // Freeze timezone
    locale: "en-US", // Freeze locale
    headless: true,
  },
  webServer: local
    ? {
        command: "npm run e2e:server",
        url: `${baseURL}/site-map`,
        ignoreHTTPSErrors: true,
        reuseExistingServer: false,
        timeout: 240_000,
        env: {
          E2E_PORT: String(port),
          CLOUDRON_APP_ORIGIN: baseURL,
          ...managedEnv,
          NEXT_PUBLIC_UMAMI_WEBSITE_ID: "",
          NEXT_PUBLIC_UMAMI_SRC: "",
          NEXT_TELEMETRY_DISABLED: "1",
          ENABLE_PRESS: press,
          ENABLE_PRIVACY_POLICY: "false",
          ENABLE_TERMS: "false",
          ENABLE_KIT: pageSwitch("E2E_KIT"),
        },
      }
    : undefined,
  // Browser-specific snapshot path template (includes projectName for cross-browser support)
  snapshotPathTemplate:
    "tests/e2e/{testFileName}-snapshots/{arg}-{projectName}.png",
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        // Let device preset own the DPR for stable anti-aliasing
        launchOptions: {
          args: [
            "--force-color-profile=srgb",
            "--disable-skia-runtime-opts",
            "--font-render-hinting=none",
            "--disable-lcd-text",
            "--disable-blink-features=AutomationControlled",
            "--disable-infobars",
          ],
        },
      },
    },
    {
      name: "firefox",
      use: {
        ...devices["Desktop Firefox"],
        // Let device preset own the DPR for stable anti-aliasing
      },
    },
    {
      name: "webkit",
      use: {
        ...devices["Desktop Safari"],
        // Let device preset own the DPR for stable anti-aliasing
      },
    },
    {
      name: "mobile",
      use: {
        ...devices["iPhone 13"],
        // Let device preset own the DPR for stable anti-aliasing
      },
    },
  ],
});
