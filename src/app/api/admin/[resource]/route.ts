import { ApiError, readJson, route } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/require-user";
import { resources } from "@/server/admin-resources";
import { asCatalogWrite } from "@/server/db-errors";

type Context = RouteContext<"/api/admin/[resource]">;

/** A autorização vem antes de qualquer outra coisa, inclusive de saber se o recurso existe. */
async function open(request: Request, context: Context) {
  await requireApiAdmin(request);
  const { resource } = await context.params;
  const found = Object.hasOwn(resources, resource) ? resources[resource] : undefined;
  if (!found) throw new ApiError(404, "NOT_FOUND", "Recurso não encontrado.");
  return found;
}

export const GET = route<Context>(async (request, context) => (await open(request!, context!)).list(prisma()));

export const POST = route<Context>(
  async (request, context) => {
    const resource = await open(request!, context!);
    const input = await readJson(request!, resource.schema);
    const { id } = await asCatalogWrite(() => resource.create(prisma(), input));
    return { id };
  },
  { limit: 200 },
);
