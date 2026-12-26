/** The browser draft's move into the account after a login, while it runs. */
let running: Promise<unknown> | null = null;

export function trackDraftTransfer(run: Promise<unknown>): void {
  running = run;
  const done = () => {
    if (running === run) running = null;
  };
  run.then(done, done);
}

/**
 * Until this settles, what the account holds is about to change. It never
 * rejects, and it can take as long as the save does.
 */
export async function draftTransferSettled(): Promise<void> {
  await running?.catch(() => {});
}
