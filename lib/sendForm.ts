/** How long a form waits for its answer, reading the answer included. */
export const FORM_SEND_LIMIT_MS = 20_000;

export interface SentFormAnswer {
  ok: boolean;
  status: number;
  /** `null` when the answer is not JSON. */
  body: unknown;
}

/**
 * Post a form's answers as JSON. Rejects when the request fails or the limit
 * passes. The server may still have taken an answer that timed out here.
 */
export async function sendForm(
  url: string,
  answers: unknown,
): Promise<SentFormAnswer> {
  const attempt = new AbortController();
  let limit: ReturnType<typeof setTimeout> | undefined;
  const tooLong = new Promise<never>((_resolve, reject) => {
    limit = setTimeout(() => {
      // Before the abort, or a cut-off body would read as "not JSON" and a
      // stalled 200 would count as sent.
      reject(new Error("The form was not answered in time"));
      attempt.abort();
    }, FORM_SEND_LIMIT_MS);
  });
  const answer = async (): Promise<SentFormAnswer> => {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify(answers),
      signal: attempt.signal,
    });
    const body: unknown = await response.json().catch(() => null);
    return { ok: response.ok, status: response.status, body };
  };
  try {
    return await Promise.race([answer(), tooLong]);
  } finally {
    clearTimeout(limit);
  }
}
