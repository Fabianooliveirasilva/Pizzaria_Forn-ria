import { defineConfig, devices } from "@playwright/test";
import "dotenv/config";

// banco separado: os testes criam pedidos e não podem sujar o de desenvolvimento
const database = new URL(process.env.DATABASE_URL ?? "postgresql://forneria:forneria_dev@localhost:5434/forneria");
database.pathname = "/forneria_e2e";
process.env.E2E_DATABASE_URL = database.href;

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: !!process.env.CI,
  // os testes criam dados no mesmo banco, cada um com os seus próprios
  workers: process.env.CI ? 2 : 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: "http://localhost:3100", trace: "retain-on-failure" },
  // desktop: todos os testes, nos três motores. Celular: só os testes pensados para tela pequena e toque.
  projects: [
    { name: "chromium", use: devices["Desktop Chrome"], testIgnore: /mobile\.spec/ },
    { name: "firefox", use: devices["Desktop Firefox"], testIgnore: /mobile\.spec/ },
    { name: "webkit", use: devices["Desktop Safari"], testIgnore: /mobile\.spec/ },
    { name: "pixel-7", use: devices["Pixel 7"], testMatch: /(mobile|responsive)\.spec/ },
    { name: "iphone-14", use: devices["iPhone 14"], testMatch: /(mobile|responsive)\.spec/ },
  ],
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
