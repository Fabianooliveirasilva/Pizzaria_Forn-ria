import { ApiError, readJson, route } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/require-user";
import { resources } from "@/server/admin-resources";
import { asCatalogWrite } from "@/server/db-errors";

type Context = RouteContext<"/api/admin/[resource]/[id]">;

async function open(request: Request, context: Context) {
  await requireApiAdmin(request);
  const { resource, id } = await context.params;
  const found = Object.hasOwn(resources, resource) ? resources[resource] : undefined;
  if (!found) throw new ApiError(404, "NOT_FOUND", "Recurso não encontrado.");
  return { resource: found, id };
}

export const PATCH = route<Context>(
  async (request, context) => {
    const { resource, id } = await open(request!, context!);
    const input = await readJson(request!, resource.schema);
    await asCatalogWrite(() => resource.update(prisma(), id, input));
    return { id };
  },
  { limit: 200 },
);

export const DELETE = route<Context>(
  async (request, context) => {
    const { resource, id } = await open(request!, context!);
    const remove = resource.remove;
    if (!remove) throw new ApiError(405, "NOT_ALLOWED", "Este cadastro é desativado, não excluído.");
    await asCatalogWrite(() => remove(prisma(), id));
    return { id };
  },
  { limit: 100 },
);
