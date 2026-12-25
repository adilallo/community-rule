import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MAIN_CONTENT_ID } from "../../lib/mainContent";
import messages from "../../messages/en/index";

vi.mock("../../app/components/navigation/ConditionalNavigation", () => ({
  default: () => null,
}));

vi.mock("../../app/components/navigation/Top", () => ({ default: () => null }));

vi.mock(
  "../../app/(admin)/monitor/_components/WebVitalsDashboard",
  () => ({ default: () => null }),
);

import AdminLayout from "../../app/(admin)/layout";
import MonitorPageContent from "../../app/(admin)/monitor/MonitorPageContent";

describe("/monitor inside the admin layout", () => {
  it("has one main region, the one Skip to content opens", () => {
    render(
      <AdminLayout>
        <MonitorPageContent />
      </AdminLayout>,
    );

    const main = screen.getByRole("main");
    expect(main).toHaveAttribute("id", MAIN_CONTENT_ID);
    expect(main).toContainElement(
      screen.getByRole("heading", {
        level: 1,
        name: messages.pages.monitor.title,
      }),
    );
  });
});
