export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (!process.env.DATABASE_URL) {
    console.log("[setup] DATABASE_URL is not set: skipping migrations and seed");
    return;
  }
  try {
    const { setup } = await import("./lib/setup");
    await setup();
  } catch (err) {
    // The app still boots; /api/health reports the problem.
    console.error("[setup] failed:", err instanceof Error ? err.message : err);
  }
}
