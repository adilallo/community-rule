"use client";

import List from "../../components/layout/List";
import Link from "../../components/navigation/Link";
import Divider from "../../components/utility/Divider";

const listSampleItems = [
  {
    id: "1",
    title: "Item",
    description: "Description/text only option here.",
    href: "#",
  },
  {
    id: "2",
    title: "Item",
    description: "Description/text only option here.",
    href: "#",
  },
  {
    id: "3",
    title: "Item",
    description: "Description/text only option here.",
    href: "#",
  },
  {
    id: "4",
    title: "Item",
    description: "Description/text only option here.",
    href: "#",
  },
  {
    id: "5",
    title: "Item",
    description: "Description/text only option here.",
    href: "#",
  },
] as const;

export default function ComponentsPreview() {
  return (
    <div className="min-h-screen bg-[var(--color-surface-default-primary)] p-[var(--space-800)]">
      <div className="mx-auto max-w-[1200px] space-y-[var(--space-1000)]">
        <header className="space-y-[var(--space-200)]">
          <h1 className="font-bricolage-grotesque text-[48px] font-bold leading-[56px] text-[var(--color-content-default-primary)]">
            Component Preview
          </h1>
          <p className="text-[18px] leading-[24px] text-[var(--color-content-default-secondary)]">
            Navigation Link (Figma 21861:21428) and List (21863:45631 / 45493 /
            4405) with ListEntry (21844:4118). Use Tab and hover to review
            states.
          </p>
        </header>

        <section className="space-y-[var(--space-400)]">
          <h2 className="font-bricolage-grotesque text-large-heading text-[var(--color-content-default-primary)]">
            Link
          </h2>
          <div className="flex flex-col gap-8 rounded-[var(--radius-300)] bg-[var(--color-surface-default-secondary)] p-[var(--space-800)]">
            <div>
              <p className="mb-4 text-small-paragraph text-[var(--color-content-default-tertiary)]">
                Light surface
              </p>
              <div className="flex flex-col gap-4 rounded-lg bg-white p-6">
                <div className="flex flex-wrap gap-6">
                  <Link type="primary" variant="default" palette="default" href="#">
                    Primary / default
                  </Link>
                  <Link
                    type="primary"
                    variant="paragraph"
                    palette="default"
                    href="#"
                  >
                    Primary / paragraph
                  </Link>
                  <Link
                    type="secondary"
                    variant="default"
                    palette="default"
                    href="#"
                  >
                    Secondary / default
                  </Link>
                  <Link
                    type="secondary"
                    variant="paragraph"
                    palette="default"
                    href="#"
                  >
                    Secondary / paragraph
                  </Link>
                </div>
                <div className="flex flex-wrap gap-6">
                  <Link
                    type="primary"
                    variant="paragraph"
                    palette="default"
                    onClick={() => undefined}
                  >
                    Button (paragraph)
                  </Link>
                </div>
              </div>
            </div>

            <div>
              <p className="mb-4 text-small-paragraph text-[var(--color-content-default-tertiary)]">
                Dark surface
              </p>
              <div className="flex flex-col gap-4 rounded-lg bg-[var(--color-gray-800)] p-6">
                <div className="flex flex-wrap gap-6">
                  <Link type="primary" variant="default" palette="inverse" href="#">
                    Primary / default
                  </Link>
                  <Link
                    type="primary"
                    variant="paragraph"
                    palette="inverse"
                    href="#"
                  >
                    Primary / paragraph
                  </Link>
                  <Link
                    type="secondary"
                    variant="default"
                    palette="inverse"
                    href="#"
                  >
                    Secondary / default
                  </Link>
                  <Link
                    type="secondary"
                    variant="paragraph"
                    palette="inverse"
                    href="#"
                  >
                    Secondary / paragraph
                  </Link>
                </div>
                <div className="flex flex-wrap gap-6">
                  <Link
                    type="primary"
                    variant="paragraph"
                    palette="inverse"
                    onClick={() => undefined}
                  >
                    Button (paragraph)
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-[var(--space-400)]">
          <h2 className="font-bricolage-grotesque text-large-heading text-[var(--color-content-default-primary)]">
            Divider
          </h2>
          <p className="text-small-paragraph text-[var(--color-content-default-tertiary)]">
            Utility / Divider (450:1941). List rows use the Content line; Menu is
            slightly higher-contrast.
          </p>
          <div className="max-w-md space-y-4">
            <div>
              <p className="mb-1 text-x-small-paragraph text-[var(--color-content-default-tertiary)]">
                Content
              </p>
              <Divider type="content" orientation="horizontal" />
            </div>
            <div>
              <p className="mb-1 text-x-small-paragraph text-[var(--color-content-default-tertiary)]">
                Menu
              </p>
              <Divider type="menu" orientation="horizontal" />
            </div>
          </div>
        </section>

        <section className="space-y-[var(--space-600)]">
          <h2 className="font-bricolage-grotesque text-large-heading text-[var(--color-content-default-primary)]">
            List
          </h2>
          <p className="text-small-paragraph text-[var(--color-content-default-tertiary)]">
            List frame: S (21863:45631), M (21863:45493), L (21844:4405). Row:
            ListEntry (21844:4118).
          </p>
          <div className="space-y-[var(--space-600)]">
            <div>
              <h3 className="mb-2 text-sm font-medium text-[var(--color-content-default-secondary)]">
                Small
              </h3>
              <div className="mx-auto max-w-[1044px]">
                <List items={[...listSampleItems]} size="s" />
              </div>
            </div>
            <div>
              <h3 className="mb-2 text-sm font-medium text-[var(--color-content-default-secondary)]">
                Medium
              </h3>
              <div className="mx-auto max-w-[1044px]">
                <List items={[...listSampleItems]} size="m" />
              </div>
            </div>
            <div>
              <h3 className="mb-2 text-sm font-medium text-[var(--color-content-default-secondary)]">
                Large
              </h3>
              <div className="mx-auto max-w-[1590px]">
                <List items={[...listSampleItems]} size="l" />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
