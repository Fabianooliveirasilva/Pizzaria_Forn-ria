import { expect, test } from "@playwright/test";

test("a página inicial responde em português com o nome da marca", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Fornéria");
  expect(response?.headers()["x-powered-by"]).toBeUndefined();
});
