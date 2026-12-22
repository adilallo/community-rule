import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const getSessionUserMock = vi.fn();
const notFoundMock = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
const redirectMock = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

vi.mock("next/navigation", () => ({
  notFound: () => notFoundMock(),
  redirect: (url: string) => redirectMock(url),
}));

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
}));

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
}));

vi.mock("../../app/(admin)/monitor/MonitorPageContent", () => ({
  default: () => null,
}));

import MonitorPage from "../../app/(admin)/monitor/page";

describe("/monitor", () => {
  beforeEach(() => {
    isDatabaseConfiguredMock.mockReset();
    getSessionUserMock.mockReset();
    notFoundMock.mockClear();
    redirectMock.mockClear();
  });

  it("404s when the database is not configured", async () => {
    isDatabaseConfiguredMock.mockReturnValue(false);
    await expect(MonitorPage()).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFoundMock).toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("sends logged-out visitors to login", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue(null);
    await expect(MonitorPage()).rejects.toThrow(
      "NEXT_REDIRECT:/login?next=/monitor",
    );
    expect(redirectMock).toHaveBeenCalledWith("/login?next=/monitor");
  });
});
