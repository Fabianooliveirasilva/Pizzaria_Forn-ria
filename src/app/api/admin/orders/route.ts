import { route } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/require-user";
import { listAdminOrders } from "@/server/admin";

export const GET = route(async (request) => {
  await requireApiAdmin(request!);
  return listAdminOrders(prisma());
});
