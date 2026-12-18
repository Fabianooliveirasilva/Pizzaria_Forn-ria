import { z } from "zod";
import "./zod-config";
import { phone } from "./order";

const required = (label: string, max: number) => z.string().trim().min(1, `Informe ${label}.`).max(max, `${label} muito longo.`);

export const email = z.email("Informe um e-mail válido.").max(120);
export const password = z.string().min(10, "Use pelo menos 10 caracteres.").max(128, "Senha muito longa.");

export const signInForm = z.object({ email, password: z.string().min(1, "Informe a senha.").max(128) });
export const signUpForm = z.object({ name: required("seu nome", 80), email, password });

export const profile = z.object({ name: required("seu nome", 80), phone: phone.or(z.literal("")) });

export const address = z.object({
  label: required("um nome para o endereço", 40),
  street: required("a rua", 120),
  number: required("o número", 20),
  complement: z.string().trim().max(80).optional(),
  neighborhood: required("o bairro", 80),
  reference: z.string().trim().max(120).optional(),
});

export type AddressInput = z.infer<typeof address>;
