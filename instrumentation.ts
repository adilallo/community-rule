export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { writeOutAbortReasons } = await import("./lib/server/abortReasons");
    writeOutAbortReasons();
  }
}
