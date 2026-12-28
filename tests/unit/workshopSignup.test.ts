import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildWorkshopConfirmationMail,
  buildWorkshopInboxMail,
} from "../../lib/workshopSignupMail";
import {
  EMPTY_WORKSHOP_FORM_VALUES,
  suggestWorkshopRoute,
  type WorkshopFormValues,
} from "../../lib/workshopSignup";
import { parseWorkshopSignupPayload } from "../../lib/server/validation/workshopSignupSchemas";

const values: WorkshopFormValues = {
  ...EMPTY_WORKSHOP_FORM_VALUES,
  challenges: ["big-change"],
  organizationName: "Northside Credit Union",
  organizationKind: "credit-union",
  memberCount: "1000-10000",
  contactName: "Ada Lovelace",
  email: "ada@example.com",
  sourcePage: "/workshops",
  sourceUrl: "https://communityrule.com/workshops",
};

describe("suggestWorkshopRoute", () => {
  it("sends volunteer-run groups to the kit", () => {
    expect(
      suggestWorkshopRoute({
        organizationKind: "volunteer",
        memberCount: "10000-100000",
      }),
    ).toEqual({
      largeOrganization: false,
      note: "Volunteer-run group: send the kit and office hours.",
    });
  });

  it("flags 1,000 or more members as a large organization and names no price", () => {
    const route = suggestWorkshopRoute({
      organizationKind: "credit-union",
      memberCount: "1000-10000",
    });
    expect(route.largeOrganization).toBe(true);
    expect(route.note).toBe(
      "Large organization: call with the facilitator lead.",
    );
    expect(route.note.toLowerCase()).not.toMatch(/price|fee|\$|£|€/);
  });

  it("sends smaller leagues to a partnership call", () => {
    expect(
      suggestWorkshopRoute({
        organizationKind: "league",
        memberCount: "under-1000",
      }).note,
    ).toBe("League, association or co-op developer: partnership call.");
  });

  it("sends everyone else the one-page brief", () => {
    expect(
      suggestWorkshopRoute({
        organizationKind: "housing-coop",
        memberCount: "not-sure",
      }).note,
    ).toBe("Send the one-page brief, then offer a call.");
  });
});

describe("workshop signup mail", () => {
  it("keeps a price out of the inbox note and the confirmation", () => {
    const inbox = buildWorkshopInboxMail({
      values,
      routeNote: "Large organization: call with the facilitator lead.",
      largeOrganization: true,
      requestId: "req-1",
      schedulingUrl: "https://calendar.example/workshop",
    });
    const confirmation = buildWorkshopConfirmationMail({
      largeOrganization: true,
      schedulingUrl: "https://calendar.example/workshop",
      organizationName: values.organizationName,
      origin: "https://communityrule.info",
    });
    const combined = `${inbox.text}\n${confirmation.text}`.toLowerCase();
    expect(combined).not.toMatch(/price|fee|\$|£|€/);
    expect(confirmation.text).toContain("two working days");
    expect(confirmation.text).toContain("Choose a time");
    expect(inbox.text).toContain("Northside Credit Union");
    expect(inbox.text).toContain("https://communityrule.com/workshops");
  });
});

describe("buildWorkshopConfirmationMail", () => {
  afterEach(() => vi.unstubAllEnvs());

  const bookingUrl = "https://calendar.example/workshop?a=1&b=2";
  const build = (
    input: Partial<Parameters<typeof buildWorkshopConfirmationMail>[0]> = {},
  ) =>
    buildWorkshopConfirmationMail({
      largeOrganization: false,
      schedulingUrl: "",
      organizationName: "Northside Credit Union",
      origin: "https://communityrule.info",
      ...input,
    });
  const read = (html: string) =>
    new DOMParser().parseFromString(html, "text/html");

  it.each([true, false])(
    "carries the approved words when largeOrganization is %s",
    (largeOrganization) => {
      const mail = build({ largeOrganization, schedulingUrl: bookingUrl });
      expect(mail.subject).toBe("We got your message");
      const doc = read(mail.html);
      expect(doc.querySelector("h1")?.textContent).toBe("We got your message");
      for (const body of [mail.text, doc.body.textContent ?? ""]) {
        expect(body).toContain(
          "Thanks for writing to us about Northside Credit Union. Dani Shipley will read it closely and reply within two working days, usually with a question or two and a few times to talk.",
        );
        expect(body).toContain(
          "The kit has the facilitator guide and printable worksheets for five short meetings. It shows what people do in each meeting. You can find it at communityrule.info/kit.",
        );
        expect(body).toContain(
          "Dani Shipley, CommunityRule workshops, Media Economies Design Lab, University of Colorado Boulder",
        );
        expect(body).toContain(
          "You got this email because you wrote to us at communityrule.info.",
        );
        expect(body.includes("Want to pick a time now?")).toBe(
          largeOrganization,
        );
        expect(body.includes("Choose a time")).toBe(largeOrganization);
      }
      expect(
        doc.querySelector('a[href="https://communityrule.info/kit"]'),
      ).not.toBeNull();
      expect(doc.querySelector(`a[href="${bookingUrl}"]`) !== null).toBe(
        largeOrganization,
      );
    },
  );

  it("does not name the kit while that page is off", () => {
    vi.stubEnv("ENABLE_KIT", "");
    const mail = build();
    const doc = read(mail.html);
    for (const body of [mail.text, doc.body.textContent ?? ""]) {
      expect(body).not.toMatch(/\bkit\b/i);
      expect(body).toContain("Dani Shipley will read it closely");
    }
    expect(mail.html).not.toContain("/kit");
    expect(doc.querySelectorAll("p:empty")).toHaveLength(0);
  });

  it("offers no booking to a large organization until there is an address", () => {
    expect(build({ largeOrganization: true, schedulingUrl: " " })).toEqual(
      build(),
    );
  });

  it("ends with the lab's logo above its name and address", () => {
    const doc = read(build({ origin: "https://staging.example/" }).html);
    const logo = doc.querySelector('img[alt="MEDLab"]');
    expect(logo?.getAttribute("src")).toBe(
      "https://staging.example/assets/logos/medlab.png",
    );
    expect(logo?.nextElementSibling?.textContent).toMatch(
      /^CommunityRule is made by .* Boulder, CO 80309$/,
    );
  });

  it("shows an organization name as text", () => {
    const name = `$& <img src=x> "Bakers" & Co`;
    const mail = build({ organizationName: name });
    expect(mail.text).toContain(`about ${name}.`);
    expect(read(mail.html).body.textContent).toContain(`about ${name}.`);
    expect(mail.html).not.toContain("<img src=x>");
  });

  it.each([
    "https://evil.example",
    "win at evil.example/prize",
    "www.evil",
    "",
  ])(
    "leaves out a name that reads as a web address: %s",
    (organizationName) => {
      const mail = build({ organizationName });
      expect(mail.text).toContain("Thanks for writing to us. Dani");
      expect(mail.text + mail.html).not.toContain("evil");
    },
  );
});

describe("parseWorkshopSignupPayload", () => {
  it("keeps answers and reports each missing required field", () => {
    const parsed = parseWorkshopSignupPayload({
      unspokenQuestion: "How do we grow?",
      organizationName: "Northside",
      email: "not-an-email",
    });
    expect(parsed.values.unspokenQuestion).toBe("How do we grow?");
    expect(parsed.values.organizationName).toBe("Northside");
    expect(parsed.fieldErrors.challenges).toBe("required");
    expect(parsed.fieldErrors.organizationKind).toBe("required");
    expect(parsed.fieldErrors.memberCount).toBe("required");
    expect(parsed.fieldErrors.contactName).toBe("required");
    expect(parsed.fieldErrors.email).toBe("invalid");
  });

  it("accepts the full field set", () => {
    const parsed = parseWorkshopSignupPayload({
      ...values,
      startedAt: Date.now() - 10_000,
    });
    expect(parsed.fieldErrors).toEqual({});
    expect(parsed.values.email).toBe("ada@example.com");
  });
});
