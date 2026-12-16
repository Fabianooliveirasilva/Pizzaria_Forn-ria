import { describe, expect, it } from "vitest";
import { formatBRL } from "@/lib/money";

describe("formatBRL", () => {
  it("formata centavos como real", () => {
    expect(formatBRL(5800).replace(/\s/g, " ")).toBe("R$ 58,00");
    expect(formatBRL(123456).replace(/\s/g, " ")).toBe("R$ 1.234,56");
  });
});
