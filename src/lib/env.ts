import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  NEXT_PUBLIC_SITE_URL: z.url({ protocol: /^https?$/ }),
});

export type Env = z.infer<typeof schema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = schema.safeParse(source);
  if (!result.success) {
    const names = result.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new Error(`Variáveis de ambiente inválidas ou ausentes: ${names}`);
  }
  return result.data;
}

const authSchema = z
  .object({
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url({ protocol: /^https?$/ }),
    TRUST_PROXY: z
      .string()
      .optional()
      .transform((value) => value === "true"),
  })
  // o segredo de exemplo é público: inaceitável em um site de verdade
  .refine((e) => !(e.BETTER_AUTH_URL.startsWith("https://") && e.BETTER_AUTH_SECRET.startsWith("dev-only")), {
    path: ["BETTER_AUTH_SECRET"],
  });

export function parseAuthEnv(source: Record<string, string | undefined>) {
  const result = authSchema.safeParse(source);
  if (!result.success) {
    const names = result.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new Error(`Variáveis de ambiente inválidas ou ausentes: ${names}`);
  }
  return result.data;
}

/** Pagamento online é sempre simulado; desligado, o site oferece só o pagamento presencial. */
export const paymentSimulationEnabled = (): boolean => process.env.PAYMENT_SIMULATION === "true";
