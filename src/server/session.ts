import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/lib/auth";

export const getSession = cache(async () => auth().api.getSession({ headers: await headers() }));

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
