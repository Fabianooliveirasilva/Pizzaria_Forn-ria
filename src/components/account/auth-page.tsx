import { Suspense } from "react";
import { PageTitle } from "@/components/layout/page-title";
import { safeNext } from "@/lib/safe-next";
import { AuthForm } from "./auth-form";

type Search = Promise<Record<string, string | string[] | undefined>>;

export function AuthPage({ mode, searchParams }: { mode: "entrar" | "cadastro"; searchParams: Search }) {
  return (
    <>
      <PageTitle>{mode === "entrar" ? "Entrar" : "Criar conta"}</PageTitle>
      <div className="mx-auto max-w-7xl px-5 py-10">
        <Suspense fallback={<p aria-busy="true">Abrindo</p>}>
          <Content mode={mode} searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function Content({ mode, searchParams }: { mode: "entrar" | "cadastro"; searchParams: Search }) {
  const { next } = await searchParams;
  return <AuthForm mode={mode} next={safeNext(typeof next === "string" ? next : null)} />;
}
