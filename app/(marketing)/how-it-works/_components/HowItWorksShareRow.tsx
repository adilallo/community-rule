"use client";

import { useCallback, useState } from "react";
import Alert from "../../../components/modals/Alert";
import Button from "../../../components/buttons/Button";
import { HOW_IT_WORKS_RULE_CARD_ID } from "../../../../lib/howItWorksGuide";

const CARD_PRINT_STYLE_ID = "how-it-works-card-print";

function installCardPrintStyle(): () => void {
  document.getElementById(CARD_PRINT_STYLE_ID)?.remove();
  const style = document.createElement("style");
  style.id = CARD_PRINT_STYLE_ID;
  style.textContent = `@media print {
    body * { visibility: hidden; }
    #${HOW_IT_WORKS_RULE_CARD_ID},
    #${HOW_IT_WORKS_RULE_CARD_ID} * { visibility: visible; }
    #${HOW_IT_WORKS_RULE_CARD_ID} {
      position: absolute;
      left: 0;
      top: 0;
      width: 100%;
    }
  }`;
  document.head.appendChild(style);
  return () => style.remove();
}

type HowItWorksShareRowProps = {
  sendLabel: string;
  copyLabel: string;
  printLabel: string;
  copiedTitle: string;
  copyFailedTitle: string;
  mailtoHref: string;
  wikiMarkdown: string;
};

export default function HowItWorksShareRow({
  sendLabel,
  copyLabel,
  printLabel,
  copiedTitle,
  copyFailedTitle,
  mailtoHref,
  wikiMarkdown,
}: HowItWorksShareRowProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(wikiMarkdown);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }, [wikiMarkdown]);

  const handlePrint = useCallback(() => {
    const removeStyle = installCardPrintStyle();
    const cleanup = () => {
      removeStyle();
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
  }, []);

  return (
    <div className="flex w-full flex-col gap-[var(--space-400)]">
      <div className="flex flex-wrap items-start gap-[var(--space-300)]">
        <Button
          buttonType="outline"
          palette="default"
          size="small"
          href={mailtoHref}
        >
          {sendLabel}
        </Button>
        <Button
          buttonType="outline"
          palette="default"
          size="small"
          onClick={handleCopy}
        >
          {copyLabel}
        </Button>
        <Button
          buttonType="outline"
          palette="default"
          size="small"
          onClick={handlePrint}
        >
          {printLabel}
        </Button>
      </div>
      {status !== "idle" ? (
        <Alert
          type="banner"
          status={status === "copied" ? "positive" : "danger"}
          size="s"
          title={status === "copied" ? copiedTitle : copyFailedTitle}
          hasBodyText={false}
          onClose={() => setStatus("idle")}
        />
      ) : null}
    </div>
  );
}
