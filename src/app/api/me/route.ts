import { readJson, route } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/require-user";
import { profile } from "@/schemas/account";

export const PATCH = route(
  async (request) => {
    const user = await requireApiUser(request!);
    // o schema só tem nome e telefone: e-mail e papel não mudam por aqui
    const data = await readJson(request!, profile);
    await prisma().user.update({ where: { id: user.id }, data: { name: data.name, phone: data.phone || null } });
    return { name: data.name, phone: data.phone };
  },
  { limit: 30 },
);
