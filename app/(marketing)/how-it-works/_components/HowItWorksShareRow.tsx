"use client";

import { useCallback, useState } from "react";
import Alert from "../../../components/modals/Alert";
import Button from "../../../components/buttons/Button";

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
