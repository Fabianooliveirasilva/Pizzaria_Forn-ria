import type { Metadata } from "next";
import { AuthPage } from "@/components/account/auth-page";

export const metadata: Metadata = { title: "Criar conta", robots: { index: false } };

export default function Page({ searchParams }: PageProps<"/cadastro">) {
  return <AuthPage mode="cadastro" searchParams={searchParams} />;
}
