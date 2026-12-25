import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders } from "../utils/test-utils";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/login/confirm",
}));

const draftQuestion = vi.hoisted(() => vi.fn());
vi.mock("../../lib/server/loginLinkDraft", () => ({
  draftQuestionForLoginLink: draftQuestion,
}));

import copy from "../../messages/en/components/draftQuestion.json";
import LoginConfirmPage, {
  generateMetadata,
} from "../../app/(app)/login/confirm/page";

const query = (token: string) => ({
  searchParams: Promise.resolve({ token }),
});

describe("/login/confirm", () => {
  beforeEach(() => {
    draftQuestion.mockReset().mockResolvedValue(null);
  });

  it.each([
    ["a-token-value-long-enough", "Open this login link"],
    ["cut", "This login link is missing"],
  ])(
    "gives the tab the page's title and the site name (%s)",
    async (token, title) => {
      expect((await generateMetadata(query(token))).title).toEqual({
        absolute: `${title} — CommunityRule`,
      });
      renderWithProviders(await LoginConfirmPage(query(token)));
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
        title,
      );
    },
  );

  it("posts the token to be spent", async () => {
    const { container } = renderWithProviders(
      await LoginConfirmPage(query("a-token-value-long-enough")),
    );
    expect(
      screen.getByRole("button", { name: "Continue" }),
    ).toBeInTheDocument();
    expect(container.querySelector("form")).toHaveAttribute(
      "action",
      "/api/auth/magic-link/verify?token=a-token-value-long-enough",
    );
  });

  it("asks which draft to keep when the link would replace the account's", async () => {
    const revision = "2026-12-20T10:00:00.000Z";
    draftQuestion.mockResolvedValue(revision);
    const link = query("a-token-value-long-enough");

    expect((await generateMetadata(link)).title).toEqual({
      absolute: `${copy.loginLink.title} — CommunityRule`,
    });
    renderWithProviders(await LoginConfirmPage(link));

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      copy.loginLink.title,
    );
    expect(screen.getByText(copy.loginLink.description)).toBeInTheDocument();
    const answers = [copy.keep, copy.loginLink.proceed].map((name) => {
      const { form } = screen.getByRole<HTMLButtonElement>("button", { name });
      return Object.fromEntries(new FormData(form as HTMLFormElement));
    });
    const token = "a-token-value-long-enough";
    expect(answers).toEqual([
      { token, draft: "keep", revision },
      { token, draft: "replace", revision },
    ]);
  });

  it("says that Continue saves the link's draft when the account's is gone", async () => {
    const { container } = renderWithProviders(
      await LoginConfirmPage({
        searchParams: Promise.resolve({
          token: "a-token-value-long-enough",
          draft: "gone",
        }),
      }),
    );
    expect(screen.getByText(copy.loginLink.gone)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: copy.keep })).toBeNull();
    expect([...new FormData(container.querySelector("form")!).keys()]).toEqual([
      "token",
    ]);
  });

  it("looks nothing up for a link that was cut short", async () => {
    renderWithProviders(await LoginConfirmPage(query("cut")));
    expect(draftQuestion).not.toHaveBeenCalled();
  });
});
