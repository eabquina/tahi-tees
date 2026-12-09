import { hasDb } from "./db";
import { UserError } from "./orders";

export async function handle(fn: () => Promise<unknown>, okStatus = 200): Promise<Response> {
  if (!hasDb()) return Response.json({ error: "The database is not configured." }, { status: 503 });
  try {
    return Response.json(await fn(), { status: okStatus });
  } catch (err) {
    if (err instanceof UserError) return Response.json({ error: err.message }, { status: err.status });
    console.error(err);
    return Response.json({ error: "Something went wrong on the server." }, { status: 500 });
  }
}

export async function body(req: Request): Promise<Record<string, unknown>> {
  try {
    const b = await req.json();
    return b && typeof b === "object" ? b : {};
  } catch {
    throw new UserError("The request body must be JSON.");
  }
}
