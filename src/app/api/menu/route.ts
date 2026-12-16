import { route } from "@/lib/http";
import { getMenu } from "@/server/storefront";

export const GET = route(() => getMenu());
