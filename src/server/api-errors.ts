import { ApiError } from "@/lib/http";
import { OrderError } from "./orders";
import { PricingError } from "./pizza-pricing";
import { CartItemError } from "./quote";

/** Traduz os erros das regras de negócio para o envelope HTTP. */
export async function asApi<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof CartItemError) throw new ApiError(422, error.code, error.message, { item: error.item });
    if (error instanceof PricingError) throw new ApiError(422, error.code, error.message);
    if (error instanceof OrderError) {
      const conflict = error.code === "PRICE_CHANGED" || error.code === "STORE_CLOSED" || error.code === "CANNOT_CANCEL";
      throw new ApiError(conflict ? 409 : 422, error.code, error.message);
    }
    throw error;
  }
}
