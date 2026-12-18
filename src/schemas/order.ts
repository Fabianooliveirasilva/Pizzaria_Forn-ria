import { z } from "zod";
import "./zod-config";
import { parseBRL } from "@/lib/money";
import { fulfillment, quoteRequest } from "./quote";

const text = (label: string, max: number) => z.string().trim().min(2, `Informe ${label}.`).max(max, `${label} muito longo.`);

/** Telefone com DDD: 10 ou 11 dígitos, aceitando a máscara que a pessoa digitar. */
export const phone = z
  .string()
  .transform((value) => {
    const digits = value.replace(/\D/g, "");
    // quem digita +55 ou 55 na frente: 12 ou 13 dígitos começando por 55
    return /^55\d{10,11}$/.test(digits) ? digits.slice(2) : digits;
  })
  .pipe(z.string().regex(/^\d{10,11}$/, "Informe o telefone com DDD."));

export const orderRequest = quoteRequest
  .extend({
    fulfillment,
    customerName: text("seu nome", 80),
    customerPhone: phone,
    street: z.string().trim().max(120).optional(),
    addressNumber: z.string().trim().max(20).optional(),
    complement: z.string().trim().max(80).optional(),
    reference: z.string().trim().max(120).optional(),
    paymentMethod: z.enum(["PIX", "CARD_ONLINE", "CARD_ON_DELIVERY", "CASH"]),
    changeForCents: z.int().positive().max(1_000_000).optional(),
    /** Total que a pessoa viu: se o preço mudou, o pedido não é criado sem ela saber. */
    expectedTotalCents: z.int().nonnegative(),
  })
  .superRefine((order, context) => {
    if (order.fulfillment !== "DELIVERY") return;
    for (const [field, message] of [
      ["neighborhood", "Escolha o bairro."],
      ["street", "Informe a rua."],
      ["addressNumber", "Informe o número."],
    ] as const) {
      if (!order[field]) context.addIssue({ code: "custom", path: [field], message });
    }
  });

export type OrderRequest = z.infer<typeof orderRequest>;

/** Campos da tela de finalização (texto como a pessoa digita). */
export const checkoutForm = z
  .object({
    customerName: text("seu nome", 80),
    customerPhone: z.string().refine((v) => phone.safeParse(v).success, "Informe o telefone com DDD."),
    fulfillment,
    neighborhood: z.string(),
    street: z.string().trim().max(120),
    addressNumber: z.string().trim().max(20),
    complement: z.string().trim().max(80),
    reference: z.string().trim().max(120),
    paymentMethod: z.enum(["PIX", "CARD_ONLINE", "CARD_ON_DELIVERY", "CASH"]),
    changeFor: z.string().refine((v) => v.trim() === "" || parseBRL(v) !== undefined, "Digite um valor, como 100,00."),
  })
  .superRefine((form, context) => {
    if (form.fulfillment !== "DELIVERY") return;
    for (const [field, message] of [
      ["neighborhood", "Escolha o bairro."],
      ["street", "Informe a rua."],
      ["addressNumber", "Informe o número."],
    ] as const) {
      if (!form[field]) context.addIssue({ code: "custom", path: [field], message });
    }
  });

export type CheckoutForm = z.infer<typeof checkoutForm>;
