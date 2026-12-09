import { handle } from "@/lib/api";
import { movePurchaseOrder, UserError } from "@/lib/orders";

const actions = { order: "ordered", receive: "received" } as const;

export async function POST(_req: Request, ctx: RouteContext<"/api/purchase-orders/[id]/[action]">) {
  const { id, action } = await ctx.params;
  return handle(async () => {
    const to = actions[action as keyof typeof actions];
    if (!to) throw new UserError(`Unknown action ${action}.`, 404);
    return movePurchaseOrder(Number(id) || 0, to);
  });
}
