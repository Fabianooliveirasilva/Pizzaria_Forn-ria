import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { ensureAdmin } from "../src/server/admin";
import { seed } from "./seed-lib";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

try {
  await seed(db);
  console.log("Seed concluído.");

  const { SEED_ADMIN_EMAIL: email, SEED_ADMIN_PASSWORD: password } = process.env;
  if (!email || !password) {
    console.log("Administrador não criado: defina SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD no .env.");
  } else {
    const result = await ensureAdmin(db, email, password);
    console.log(
      {
        CREATED: "Administrador criado.",
        EXISTS: "Administrador já existia (a senha não foi alterada).",
        NOT_ADMIN: "Já há uma conta comum com esse e-mail; ela não foi promovida. Use outro e-mail.",
      }[result],
    );
  }
} finally {
  await db.$disconnect();
}
