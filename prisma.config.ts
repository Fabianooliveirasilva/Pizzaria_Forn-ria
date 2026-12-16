import "dotenv/config";
import { defineConfig } from "prisma/config";

// `prisma generate` não conecta ao banco; o fallback evita falhar onde DATABASE_URL ainda não existe.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  datasource: { url: process.env.DATABASE_URL ?? "postgresql://placeholder:placeholder@localhost:5432/placeholder" },
});
