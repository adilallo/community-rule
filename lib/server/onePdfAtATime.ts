/** On the process, because each route can be built with its own copy of this file. */
const line = globalThis as unknown as { lastPdf?: Promise<void> };

/**
 * The server has little memory, and a PDF with its fonts takes much of it.
 * Every PDF the app makes waits here. Read the Rule inside `work`, because it
 * can change or go while waiting.
 */
export function onePdfAtATime<T>(work: () => Promise<T>): Promise<T> {
  const done = (line.lastPdf ?? Promise.resolve()).then(work);
  // Without its result, or the last PDF would stay in memory.
  line.lastPdf = done.then(
    () => {},
    () => {},
  );
  return done;
}
