import { execFileSync } from "node:child_process";
import "dotenv/config";
import pg from "pg";
import type { TestProject } from "vitest/node";

/** Recria um banco só de testes e aplica as migrations do zero. */
export default async function setup(project: TestProject) {
  const base = process.env.DATABASE_URL;
  if (!base) throw new Error("Defina DATABASE_URL (veja .env.example) e rode `pnpm db:up`.");
  const url = new URL(base);
  url.pathname = "/forneria_test";

  const admin = new pg.Client({ connectionString: base });
  await admin.connect();
  await admin.query("DROP DATABASE IF EXISTS forneria_test WITH (FORCE)");
  await admin.query("CREATE DATABASE forneria_test");
  await admin.end();

  execFileSync("node_modules/.bin/prisma", ["migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: url.href },
    stdio: "pipe",
  });
  project.provide("databaseUrl", url.href);
}

declare module "vitest" {
  interface ProvidedContext {
    databaseUrl: string;
  }
}
