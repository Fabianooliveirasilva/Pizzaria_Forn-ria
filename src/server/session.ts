import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/lib/auth";

export const getSession = cache(async () => {
  // os cabeçalhos primeiro: no build a página para aqui, e a autenticação (que exige segredos) nem é iniciada
  const requestHeaders = await headers();
  return auth().api.getSession({ headers: requestHeaders });
});

/** Para páginas: a verificação real, feita no servidor. */
export async function requireUser(next: string) {
  const session = await getSession();
  if (!session) redirect(`/entrar?next=${encodeURIComponent(next)}`);
  return session.user;
}

/** Cada página do painel chama esta verificação; o layout sozinho não protege as páginas. */
export async function requireAdmin(path: string) {
  const user = await requireUser(path);
  if (user.role !== "admin") notFound();
  return user;
}
