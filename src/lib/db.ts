import postgres from "postgres";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

export type Db = PostgresJsDatabase<typeof schema>;

let db: Db | null = null;

export function hasDb(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

// Connects on first use, never at import.
export function getDb(): Db {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  if (!db) {
    const client = postgres(url, {
      ssl: process.env.DATABASE_SSL === "disable" ? false : "require",
      max: 5,
      onnotice: () => {},
    });
    db = drizzle(client, { schema });
  }
  return db;
}
