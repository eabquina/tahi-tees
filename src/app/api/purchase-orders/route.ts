import { handle, body } from "@/lib/api";
import { createPurchaseOrder } from "@/lib/orders";

export async function POST(req: Request) {
  return handle(async () => {
    const b = await body(req);
    return createPurchaseOrder(b.supplierId, b.lines);
  }, 201);
}
