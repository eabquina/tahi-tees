import { handle } from "@/lib/api";
import { moveSalesOrder, UserError } from "@/lib/orders";

const actions = { confirm: "confirmed", deliver: "delivered" } as const;

export async function POST(_req: Request, ctx: RouteContext<"/api/sales-orders/[id]/[action]">) {
  const { id, action } = await ctx.params;
  return handle(async () => {
    const to = actions[action as keyof typeof actions];
    if (!to) throw new UserError(`Unknown action ${action}.`, 404);
    return moveSalesOrder(Number(id) || 0, to);
  });
}
