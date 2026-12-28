import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { printPart } from "../../lib/printPart";

const marked = () =>
  [...document.querySelectorAll("[data-print-part]")].map(({ id }) => id);

beforeEach(() => {
  document.body.innerHTML = `
    <header></header>
    <main id="page"><p id="card"></p><p id="list"></p></main>`;
  vi.spyOn(window, "print").mockImplementation(() => {
    window.dispatchEvent(new Event("beforeprint"));
  });
});

afterEach(() => {
  window.dispatchEvent(new Event("beforeprint"));
  vi.restoreAllMocks();
});

const part = (id: string) => document.getElementById(id) as Element;

it("marks the part and everything it sits in, and prints once", () => {
  printPart(part("card"));
  expect(window.print).toHaveBeenCalledTimes(1);
  expect(marked()).toEqual(["card"]);
  expect(part("page")).toHaveAttribute("data-print-path");
  expect(document.documentElement).toHaveAttribute("data-print-path");
  expect(document.querySelector("header")).not.toHaveAttribute(
    "data-print-path",
  );
});

it("moves the marks to the next part", () => {
  printPart(part("card"));
  printPart(part("list"));
  expect(marked()).toEqual(["list"]);
});

it("prints the whole page again from the browser's own menu", () => {
  printPart(part("card"));
  window.dispatchEvent(new Event("beforeprint"));
  expect(marked()).toEqual([]);
  expect(document.querySelector("[data-print-path]")).toBeNull();
});
