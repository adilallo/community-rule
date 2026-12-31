"use client";

import { useRef, type ReactNode } from "react";
import { useTranslation } from "../../../../contexts/MessagesContext";
import { keptWords, withWord } from "../../../../../lib/keptPart";
import { printPart } from "../../../../../lib/printPart";
import { FOCUS } from "../../_components/focus";
import { GrowingField } from "../../_components/TypedField";
import { useKept } from "../../_components/useKept";

const answers = keptWords("zine-005", { onRequest: true });

const BUTTON = `flex h-13 items-center justify-center border-2 border-[#435060] text-[18px] leading-6 -outline-offset-4! large-text:h-auto large-text:min-h-13 large-text:w-auto large-text:px-3 large-text:py-2 ${FOCUS}`;

/** The answer to one of the questions, on the card. */
export function CardAnswer({ question }: { question: number }) {
  const t = useTranslation("pages.blogPost.writeIn");
  const { value } = useKept(answers);
  const answer = value[question]?.trim();
  return (
    <span className="block min-h-9 w-full min-w-0 border-b-2 border-current text-[21px] leading-8 font-normal tracking-normal wrap-anywhere whitespace-pre-line">
      {answer || <span className="sr-only">{t("blank")}</span>}
    </span>
  );
}

/** Figma: "005 The Smallest Room" (26404:389785), "Make it yours." */
export function CardQuestions({
  questions,
  numberClassName,
  card,
  saveLabel,
  printLabel,
  clearLabel,
  children,
}: {
  questions: string[];
  numberClassName: string;
  /** The id of the card, which is all that Print prints. */
  card: string;
  saveLabel: string;
  printLabel: string;
  clearLabel: string;
  children: ReactNode;
}) {
  const t = useTranslation("pages.blogPost.writeIn");
  const { value, saves, refused } = useKept(answers);
  const list = useRef<HTMLOListElement>(null);

  return (
    <>
      <ol
        ref={list}
        className="mt-5 flex flex-col gap-4 text-[18px] leading-[1.35]"
      >
        {questions.map((question, index) => {
          const name = String(index + 1);
          return (
            <li key={question}>
              <span className="flex">
                <span aria-hidden="true" className={numberClassName}>
                  {name}
                </span>
                <label
                  id={`card-question-${name}`}
                  htmlFor={`card-answer-${name}`}
                  className="flex min-h-10 items-center"
                >
                  {question}
                </label>
              </span>
              <GrowingField
                id={`card-answer-${name}`}
                labelId={`card-question-${name}`}
                value={value[name] ?? ""}
                onChange={(text) =>
                  answers.update((words) => withWord(words, name, text))
                }
                className="mt-1 ml-11 min-h-13 border-b-2 border-current bg-white/40 large-text:ml-0"
                textClassName="px-2 py-3 text-[19px] leading-6"
              />
            </li>
          );
        })}
      </ol>
      {children}
      <label className="mt-3 -mb-2.5 inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-[18px] leading-6">
        <input
          type="checkbox"
          checked={saves}
          onChange={(event) =>
            event.target.checked ? answers.save() : answers.forget()
          }
          className={`size-6 shrink-0 accent-[#435060] [color-scheme:light] ${FOCUS}`}
        />
        {saveLabel}
      </label>
      <p role="status" className="text-[18px] leading-[1.35]">
        {refused ? <span className="block pt-3">{t("notSaved")}</span> : null}
      </p>
      <div className="mt-3.5 flex flex-wrap gap-5">
        <button
          type="button"
          onClick={() => {
            const part = document.getElementById(card);
            if (part) printPart(part);
          }}
          className={`w-[161px] bg-[#435060] text-[#e2efff] ${BUTTON}`}
        >
          {printLabel}
        </button>
        <button
          type="button"
          onClick={() => {
            answers.clear();
            list.current?.querySelector("textarea")?.focus();
          }}
          className={`w-[95px] ${BUTTON}`}
        >
          {clearLabel}
        </button>
      </div>
    </>
  );
}
