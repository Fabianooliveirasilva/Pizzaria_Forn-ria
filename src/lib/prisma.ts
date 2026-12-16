import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { parseEnv } from "./env";

const store = globalThis as unknown as { prisma?: PrismaClient };

/** Cliente criado no primeiro uso: o build não precisa de banco nem de variáveis de ambiente. */
export function prisma(): PrismaClient {
  store.prisma ??= new PrismaClient({ adapter: new PrismaPg({ connectionString: parseEnv(process.env).DATABASE_URL }) });
  return store.prisma;
}
