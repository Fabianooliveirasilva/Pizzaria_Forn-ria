import { route } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/require-user";
import { listOrders } from "@/server/orders";

export const GET = route(async (request) => listOrders(prisma(), (await requireApiUser(request!)).id));
