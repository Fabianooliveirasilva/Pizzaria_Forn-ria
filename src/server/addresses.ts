import type { PrismaClient } from "@/generated/prisma/client";
import type { AddressInput } from "@/schemas/account";

const MAX_ADDRESSES = 10;

export class AddressLimitError extends Error {
  constructor() {
    super(`Você já tem ${MAX_ADDRESSES} endereços salvos.`);
  }
}

const data = (input: AddressInput) => ({ ...input, complement: input.complement || null, reference: input.reference || null });
const fields = { id: true, label: true, street: true, number: true, complement: true, neighborhood: true, reference: true } as const;

// toda consulta filtra por userId: um ID de outra pessoa simplesmente não é encontrado
export const listAddresses = (db: PrismaClient, userId: string) =>
  db.address.findMany({ where: { userId }, orderBy: { createdAt: "asc" }, select: fields });

export type SavedAddress = Awaited<ReturnType<typeof listAddresses>>[number];

export async function createAddress(db: PrismaClient, userId: string, input: AddressInput) {
  if ((await db.address.count({ where: { userId } })) >= MAX_ADDRESSES) throw new AddressLimitError();
  return db.address.create({ data: { ...data(input), userId }, select: fields });
}

export async function updateAddress(db: PrismaClient, userId: string, id: string, input: AddressInput) {
  return (await db.address.updateMany({ where: { id, userId }, data: data(input) })).count === 1;
}

export async function deleteAddress(db: PrismaClient, userId: string, id: string) {
  return (await db.address.deleteMany({ where: { id, userId } })).count === 1;
}
