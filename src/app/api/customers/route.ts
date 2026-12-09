import { asc } from "drizzle-orm";
import { connection } from "next/server";
import { handle } from "@/lib/api";
import { getDb } from "@/lib/db";
import { customers } from "@/lib/schema";

export async function GET() {
  await connection();
  return handle(() => getDb().select().from(customers).orderBy(asc(customers.name)));
}
