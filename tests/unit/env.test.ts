import { describe, expect, it } from "vitest";
import { parseEnv } from "@/lib/env";

const valid = {
  DATABASE_URL: "postgresql://u:p@localhost:5434/db",
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
};

describe("parseEnv", () => {
  it("aceita um ambiente completo", () => {
    expect(parseEnv(valid)).toEqual(valid);
  });

  it("aponta o nome da variável inválida sem vazar o valor", () => {
    const secret = "mysql://root:segredo@host/db";
    expect(() => parseEnv({ ...valid, DATABASE_URL: secret })).toThrow("DATABASE_URL");
    expect(() => parseEnv({ ...valid, DATABASE_URL: secret })).not.toThrow(/segredo/);
  });
});
