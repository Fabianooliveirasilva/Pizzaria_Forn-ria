import { connection } from "next/server";
import { ApiError, readJson, route } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { quoteRequest } from "@/schemas/quote";
import { PricingError } from "@/server/pizza-pricing";
import { quoteItems } from "@/server/quote";

export const POST = route(
  async (request) => {
    await connection();
    const { items } = await readJson(request!, quoteRequest);
    try {
      return await quoteItems(prisma(), items);
    } catch (error) {
      if (error instanceof PricingError) throw new ApiError(422, error.code, error.message);
      throw error;
    }
  },
  { limit: 120 },
);
