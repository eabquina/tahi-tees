import { handle, body } from "@/lib/api";
import { createSalesOrder } from "@/lib/orders";

export async function POST(req: Request) {
  return handle(async () => {
    const b = await body(req);
    return createSalesOrder(b.customerId, b.lines);
  }, 201);
}
