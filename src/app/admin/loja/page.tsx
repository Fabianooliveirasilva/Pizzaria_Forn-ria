import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SettingsForm } from "@/components/admin/settings-form";
import { prisma } from "@/lib/prisma";
import { parseOpeningHours } from "@/server/hours";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Loja" };

export default function StorePage() {
  return (
    <>
      <h1 className="mb-6 font-display text-4xl">Loja</h1>
      <Suspense fallback={<p aria-busy="true">Carregando</p>}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  await requireAdmin("/admin/loja");
  await connection();
  const row = await prisma().storeSettings.findUniqueOrThrow({ where: { id: 1 } });
  return (
    <SettingsForm
      initial={{
        acceptsOrders: row.acceptsOrders,
        minOrderCents: row.minOrderCents,
        prepMinutes: row.prepMinutes,
        pricingMode: row.pricingMode,
        openingHours: parseOpeningHours(row.openingHours),
      }}
    />
  );
}
