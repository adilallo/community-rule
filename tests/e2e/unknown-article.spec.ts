import { test, expect } from "@playwright/test";

test("an address without an article answers 404", async ({ request }) => {
  const response = await request.get("/blog/no-such-article");
  expect(response.status()).toBe(404);
});
