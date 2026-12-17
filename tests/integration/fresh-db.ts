import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { seed } from "../../prisma/seed-lib";

/** Cada arquivo de teste parte do mesmo estado, sem herdar alterações dos outros. */
export async function freshDb(url: string): Promise<PrismaClient> {
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  const tables = await db.$queryRaw<Array<{ tablename: string }>>`
    select tablename from pg_tables where schemaname = 'public' and tablename <> '_prisma_migrations'`;
  await db.$executeRawUnsafe(`truncate ${tables.map((t) => `"${t.tablename}"`).join(", ")} restart identity cascade`);
  await seed(db);
  return db;
}
