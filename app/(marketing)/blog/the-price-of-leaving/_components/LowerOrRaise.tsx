"use client";

import { keptWords, withWord } from "../../../../../lib/keptPart";
import { FOCUS } from "../../_components/focus";
import { useKept } from "../../_components/useKept";

const part = keptWords("zine-009");

/** The answer to the question in the heading above it, one of two. */
export default function LowerOrRaise({
  answers,
  labelId,
  className,
}: {
  answers: string[];
  labelId: string;
  className: string;
}) {
  const { value } = useKept(part);
  return (
    <div role="radiogroup" aria-labelledby={labelId} className={className}>
      {answers.map((answer) => (
        <label
          key={answer}
          className="flex cursor-pointer items-center gap-3 min-[375px]:gap-4 md:gap-5"
        >
          <input
            type="radio"
            name="lower-or-raise"
            checked={value.answer === answer}
            onChange={() =>
              part.update((words) => withWord(words, "answer", answer))
            }
            className={`size-10 shrink-0 appearance-none rounded-none border border-[#141414] bg-clip-content p-1.5 checked:bg-[#141414] min-[375px]:size-12 md:size-24 md:p-2.5 ${FOCUS}`}
          />
          {answer}
        </label>
      ))}
    </div>
  );
}
