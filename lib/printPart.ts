const PART = "data-print-part";
const PATH = "data-print-path";

let ours = false;

function unmark() {
  document.querySelectorAll(`[${PART}], [${PATH}]`).forEach((element) => {
    element.removeAttribute(PART);
    element.removeAttribute(PATH);
  });
}

function beforePrint() {
  if (ours) {
    ours = false;
    return;
  }
  // The person prints from the browser's own menu and wants the whole page.
  window.removeEventListener("beforeprint", beforePrint);
  unmark();
}

/**
 * Prints one part of the page. The print rules in `tailwind.css` hide what is
 * beside the marks. The marks stay on, because Safari on a phone reports the
 * end of printing before it has drawn the page.
 */
export function printPart(part: Element): void {
  unmark();
  part.setAttribute(PART, "");
  for (let outer = part.parentElement; outer; outer = outer.parentElement) {
    outer.setAttribute(PATH, "");
  }
  ours = true;
  window.addEventListener("beforeprint", beforePrint);
  window.print();
}
