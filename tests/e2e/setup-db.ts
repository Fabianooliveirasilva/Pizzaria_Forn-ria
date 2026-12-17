/** Recria o banco dos testes de ponta a ponta, com a loja sempre aberta. */
import { execFileSync } from "node:child_process";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { PrismaClient } from "../../src/generated/prisma/client";
import { seed } from "../../prisma/seed-lib";
import { ensureAdmin } from "../../src/server/admin";

const url = new URL(process.env.DATABASE_URL!);
if (url.pathname !== "/forneria_e2e") throw new Error("Este script só apaga o banco forneria_e2e.");

const adminUrl = new URL(url);
adminUrl.pathname = "/postgres";
const admin = new pg.Client({ connectionString: adminUrl.href });
await admin.connect();
await admin.query("DROP DATABASE IF EXISTS forneria_e2e WITH (FORCE)");
await admin.query("CREATE DATABASE forneria_e2e");
await admin.end();

execFileSync("node_modules/.bin/prisma", ["migrate", "deploy"], { stdio: "pipe" });
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url.href }) });
await seed(db);
await ensureAdmin(db, "admin@teste.local", "admin-de-teste-123");
// duas janelas por dia cobrem as 24 horas, para os testes não dependerem do relógio
const openingHours = [0, 1, 2, 3, 4, 5, 6].flatMap((day) => [
  { day, open: "00:00", close: "23:59" },
  { day, open: "23:59", close: "00:00" },
]);
await db.storeSettings.update({ where: { id: 1 }, data: { openingHours } });
await db.$disconnect();
