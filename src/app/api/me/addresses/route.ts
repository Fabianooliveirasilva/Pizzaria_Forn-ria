import { ApiError, readJson, route } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/require-user";
import { address } from "@/schemas/account";
import { AddressLimitError, createAddress, listAddresses } from "@/server/addresses";

export const GET = route(async (request) => listAddresses(prisma(), (await requireApiUser(request!)).id));

export const POST = route(
  async (request) => {
    const user = await requireApiUser(request!);
    const input = await readJson(request!, address);
    try {
      return await createAddress(prisma(), user.id, input);
    } catch (error) {
      if (error instanceof AddressLimitError) throw new ApiError(422, "ADDRESS_LIMIT", error.message);
      throw error;
    }
  },
  { limit: 30 },
);
