import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AccountClient } from "@/components/account/account-client";
import { PageTitle } from "@/components/layout/page-title";
import { prisma } from "@/lib/prisma";
import { listAddresses } from "@/server/addresses";
import { listOrders } from "@/server/orders";
import { requireUser } from "@/server/session";
import { getStore } from "@/server/storefront";

export const metadata: Metadata = { title: "Minha conta", robots: { index: false } };

export default function AccountPage() {
  return (
    <>
      <PageTitle>Minha conta</PageTitle>
      <div className="mx-auto max-w-5xl px-5 py-10">
        <Suspense fallback={<p aria-busy="true">Abrindo a sua conta</p>}>
          <Content />
        </Suspense>
      </div>
    </>
  );
}

async function Content() {
  const user = await requireUser("/conta");
  const db = prisma();
  const [addresses, orders, store] = await Promise.all([listAddresses(db, user.id), listOrders(db, user.id), getStore()]);
  return (
    <>
      {user.role === "admin" && (
        <p className="mb-8">
          <Link href="/admin" className="font-semibold underline underline-offset-4">
            Abrir o painel da loja
          </Link>
        </p>
      )}
    <AccountClient
      user={{ name: user.name, email: user.email, phone: user.phone ?? "" }}
      addresses={addresses}
      orders={orders}
      neighborhoods={store.zones.flatMap((z) => z.neighborhoods).sort((a, b) => a.localeCompare(b, "pt-BR"))}
    />
    </>
  );
}
