import { eq } from "drizzle-orm";
import { handle } from "@/lib/api";
import { getDb } from "@/lib/db";
import { UserError } from "@/lib/orders";
import { skus } from "@/lib/schema";

export async function GET(_req: Request, ctx: RouteContext<"/api/skus/[sku]">) {
  const { sku } = await ctx.params;
  return handle(async () => {
    const [row] = await getDb().select().from(skus).where(eq(skus.sku, decodeURIComponent(sku).toUpperCase()));
    if (!row) throw new UserError(`There is no SKU ${sku}.`, 404);
    return { sku: row.sku, onHand: row.onHand, reorderLevel: row.reorderLevel, cost: row.cost, price: row.price };
  });
}
