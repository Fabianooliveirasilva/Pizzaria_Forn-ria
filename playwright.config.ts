import { defineConfig, devices } from "@playwright/test";
import "dotenv/config";

// banco separado: os testes criam pedidos e não podem sujar o de desenvolvimento
const database = new URL(process.env.DATABASE_URL ?? "postgresql://forneria:forneria_dev@localhost:5434/forneria");
database.pathname = "/forneria_e2e";
process.env.E2E_DATABASE_URL = database.href;

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: !!process.env.CI,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: "http://localhost:3100", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: devices["Desktop Chrome"] }],
  webServer: {
    command: "tsx tests/e2e/setup-db.ts && pnpm start -p 3100",
    env: {
      DATABASE_URL: database.href,
      BETTER_AUTH_URL: "http://localhost:3100",
      // cada teste de conta usa um IP próprio para não esbarrar no limite dos outros
      TRUST_PROXY: "true",
      BETTER_AUTH_SECRET: "e2e-segredo-so-para-testes-0123456789abcdef",
      PAYMENT_SIMULATION: "true",
    },
    url: "http://localhost:3100",
    reuseExistingServer: false,
  },
});
