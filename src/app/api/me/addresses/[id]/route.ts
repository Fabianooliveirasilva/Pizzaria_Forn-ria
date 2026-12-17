import { ApiError, readJson, route } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/require-user";
import { address } from "@/schemas/account";
import { deleteAddress, updateAddress } from "@/server/addresses";

type Context = RouteContext<"/api/me/addresses/[id]">;
const notFound = () => new ApiError(404, "NOT_FOUND", "Endereço não encontrado.");

export const PATCH = route<Context>(
  async (request, context) => {
    const user = await requireApiUser(request!);
    const input = await readJson(request!, address);
    if (!(await updateAddress(prisma(), user.id, (await context!.params).id, input))) throw notFound();
    return { ok: true };
  },
  { limit: 30 },
);

export const DELETE = route<Context>(
  async (request, context) => {
    const user = await requireApiUser(request!);
    if (!(await deleteAddress(prisma(), user.id, (await context!.params).id))) throw notFound();
    return { ok: true };
  },
  { limit: 30 },
);
