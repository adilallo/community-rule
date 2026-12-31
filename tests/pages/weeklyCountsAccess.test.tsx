import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import messages from "../../messages/en/index";

const {
  queryRawMock,
  findPagesMock,
  findSitesMock,
  findEarlierMock,
  findInquiriesMock,
  jar,
} = vi.hoisted(() => ({
  queryRawMock: vi.fn(),
  findPagesMock: vi.fn(),
  findSitesMock: vi.fn(),
  findEarlierMock: vi.fn(),
  findInquiriesMock: vi.fn(),
  jar: new Map<string, string>(),
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    $queryRaw: queryRawMock,
    pageVisitCount: { findMany: findPagesMock, findFirst: findEarlierMock },
    outsideSiteCount: { findMany: findSitesMock },
    workshopInquiry: { findMany: findInquiriesMock },
  },
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      jar.has(name) ? { name, value: jar.get(name) } : undefined,
    set: (name: string, value: string) => jar.set(name, value),
  }),
  headers: async () => ({ get: () => "203.0.113.10" }),
}));

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("not found");
  },
  redirect: () => {},
}));

import WeeklyCountsPage, {
  generateMetadata,
} from "../../app/(admin)/weekly-counts/page";
import WorkshopInquiriesPage from "../../app/(admin)/workshop-inquiries/page";
import { grantWorkshopInquiryAdmin } from "../../lib/server/workshopInquiryAdmin";

const copy = messages.pages.weeklyCounts;
const open = async (denied?: string, week?: string) =>
  render(
    await WeeklyCountsPage({ searchParams: Promise.resolve({ denied, week }) }),
  );
const cells = (table: HTMLElement) =>
  within(table)
    .getAllByRole("row")
    .map((row) => [...row.children].map((cell) => cell.textContent));

describe("the weekly counts page", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["Date"],
      now: new Date("2027-02-03T12:00:00Z"),
    });
    jar.clear();
    vi.stubEnv("WORKSHOP_INQUIRY_ADMIN_TOKEN", "correct-password");
    vi.stubEnv("SESSION_SECRET", "test-pepper-16chars");
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", "postgresql://test.invalid/none");
    queryRawMock.mockReset().mockResolvedValue([]);
    findPagesMock.mockReset().mockResolvedValue([]);
    findSitesMock.mockReset().mockResolvedValue([]);
    findEarlierMock.mockReset().mockResolvedValue(null);
    findInquiriesMock.mockReset().mockResolvedValue([]);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("does not exist while the password is not set", async () => {
    vi.stubEnv("WORKSHOP_INQUIRY_ADMIN_TOKEN", "");
    await expect(open()).rejects.toThrow("not found");
  });

  it("asks for the password and reads no counts before it", async () => {
    await open();
    expect(screen.getByLabelText(copy.unlockLabel)).toBeInTheDocument();
    expect(screen.queryByText(copy.unlockError)).not.toBeInTheDocument();
    expect(queryRawMock).not.toHaveBeenCalled();
    expect(findPagesMock).not.toHaveBeenCalled();
    expect(generateMetadata().robots).toEqual({ index: false, follow: false });
  });

  it("says when the password was wrong", async () => {
    expect(await grantWorkshopInquiryAdmin("wrong")).toBe(false);
    await open("1");
    expect(screen.getByText(copy.unlockError)).toBeInTheDocument();
    expect(queryRawMock).not.toHaveBeenCalled();
  });

  it("opens with the password of the workshop page, and shows every number as it is", async () => {
    await grantWorkshopInquiryAdmin("correct-password");
    queryRawMock.mockResolvedValue([
      {
        weekStart: "2027-02-01",
        started: 12,
        saveLinks: 5,
        finished: 4,
        firstInvited: 0,
      },
      {
        weekStart: "2027-01-25",
        started: 1,
        saveLinks: 0,
        finished: 1204,
        firstInvited: 1,
      },
    ]);
    await open();
    expect(cells(screen.getByRole("table"))).toEqual([
      [
        copy.columns.week,
        copy.columns.started,
        copy.columns.saveLinks,
        copy.columns.finished,
        copy.columns.firstInvited,
      ],
      ["1 February 2027", "12", "5", "4", "0"],
      ["25 January 2027", "1", "0", "1204", "1"],
    ]);
    expect(
      screen.getByText(
        /^Counting began on 19 January 2027 at 00:00 Denver time/,
      ),
    ).toBeInTheDocument();
  });

  it("says when counting starts while there is nothing to show", async () => {
    await grantWorkshopInquiryAdmin("correct-password");
    vi.stubEnv("WEEKLY_COUNTS_START", "2027-02-09T15:30:00-07:00");
    await open();
    expect(
      screen.getByText(
        "Counting starts on 9 February 2027 at 15:30 Denver time.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(copy.empty)).toBeInTheDocument();
  });

  it("shows a week of visits, and names from outside as plain text", async () => {
    await grantWorkshopInquiryAdmin("correct-password");
    findPagesMock.mockResolvedValue([
      { day: new Date("2027-01-25"), page: "/create/", visits: 3 },
      { day: new Date("2027-01-25"), page: "/learn", visits: 2 },
      { day: new Date("2027-01-31"), page: "/learn", visits: 9 },
    ]);
    findSitesMock.mockResolvedValue([
      { site: "other", visits: 8 },
      { site: "news.example.com", visits: 1 },
    ]);
    findEarlierMock.mockResolvedValue({ day: new Date("2027-01-20") });
    await open(undefined, "2027-01-27");

    expect(screen.getByText("Week from 25 January 2027")).toBeInTheDocument();
    const [pages, sites] = screen.getAllByRole("table");
    expect(cells(pages)).toEqual([
      [copy.visits.page, ...copy.visits.days, copy.visits.wholeWeek],
      ["/learn", "2", "0", "0", "0", "0", "0", "9", "11"],
      [copy.visits.kinds["/create/"], "3", "0", "0", "0", "0", "0", "0", "3"],
    ]);
    expect(cells(sites)).toEqual([
      [copy.visits.site, copy.visits.wholeWeek],
      ["news.example.com", "1"],
      [copy.visits.otherSites, "8"],
    ]);
    expect(within(sites).queryByRole("link")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: copy.visits.earlier }),
    ).toHaveAttribute("href", "/weekly-counts?week=2027-01-18#visits");
    expect(
      screen.getByRole("link", { name: copy.visits.later }),
    ).toHaveAttribute("href", "/weekly-counts?week=2027-02-01#visits");
  });

  it("is linked from the workshop messages, and back", async () => {
    await grantWorkshopInquiryAdmin("correct-password");
    await open();
    expect(
      screen.getByRole("link", { name: copy.workshopInquiries }),
    ).toHaveAttribute("href", "/workshop-inquiries");
    render(await WorkshopInquiriesPage({ searchParams: Promise.resolve({}) }));
    expect(screen.getByRole("link", { name: copy.title })).toHaveAttribute(
      "href",
      "/weekly-counts",
    );
  });
});
