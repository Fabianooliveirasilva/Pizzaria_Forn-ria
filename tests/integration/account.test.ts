import { PrismaPg } from "@prisma/adapter-pg";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { PrismaClient } from "@/generated/prisma/client";
import { createAddress, deleteAddress, listAddresses, updateAddress } from "@/server/addresses";
import { createOrder, listOrders } from "@/server/orders";
import { seed } from "../../prisma/seed-lib";

let db: PrismaClient;
const address = { label: "Casa", street: "Rua A", number: "1", neighborhood: "Urbanova" };

beforeAll(async () => {
  db = new PrismaClient({ adapter: new PrismaPg({ connectionString: inject("databaseUrl") }) });
  await seed(db);
  await db.user.deleteMany();
  await db.user.createMany({ data: ["ana", "bia"].map((id) => ({ id, name: id, email: `${id}@teste.local` })) });
});

afterAll(() => db.$disconnect());

describe("endereços", () => {
  it("cada pessoa só enxerga e altera os próprios", async () => {
    const { id } = await createAddress(db, "ana", address);
    expect(await listAddresses(db, "bia")).toEqual([]);
    expect(await updateAddress(db, "bia", id, { ...address, street: "Invadida" })).toBe(false);
    expect(await deleteAddress(db, "bia", id)).toBe(false);
    expect((await listAddresses(db, "ana"))[0]).toMatchObject({ id, street: "Rua A" });
    expect(await updateAddress(db, "ana", id, { ...address, street: "Rua B" })).toBe(true);
    expect(await deleteAddress(db, "ana", id)).toBe(true);
  });

  it("tem um limite por conta", async () => {
    for (let i = 0; i < 10; i++) await createAddress(db, "ana", address);
    await expect(createAddress(db, "ana", address)).rejects.toThrow("10 endereços");
  });
});

describe("histórico", () => {
  it("o pedido fica na conta de quem estava logado, e só nela", async () => {
    const soda = await db.product.findUniqueOrThrow({ where: { slug: "refrigerante-lata" } });
    const input = {
      items: [{ kind: "PRODUCT" as const, productId: soda.id, quantity: 1 }],
      fulfillment: "PICKUP" as const,
      customerName: "Ana",
      customerPhone: "12999990000",
      paymentMethod: "CARD_ON_DELIVERY" as const,
      expectedTotalCents: 700,
    };
    const now = new Date("2026-12-15T20:00:00-03:00");
    const { token } = await createOrder(db, input, now, "ana");
    await createOrder(db, input, now);

    expect((await listOrders(db, "ana")).map((o) => o.token)).toEqual([token]);
    expect(await listOrders(db, "bia")).toEqual([]);
  });
});
