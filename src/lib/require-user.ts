import "server-only";
import { connection } from "next/server";
import { sessionFrom } from "./auth";
import { ApiError } from "./http";

/** Para as rotas da conta: devolve quem está logado ou responde 401. */
export async function requireApiUser(request: Request) {
  await connection();
  const session = await sessionFrom(request);
  if (!session) throw new ApiError(401, "UNAUTHENTICATED", "Entre na sua conta para continuar.");
  return session.user;
}

/** Para as rotas do painel: 401 sem sessão, 403 para quem não é administrador. */
export async function requireApiAdmin(request: Request) {
  const user = await requireApiUser(request);
  if (user.role !== "admin") throw new ApiError(403, "FORBIDDEN", "Acesso restrito.");
  return user;
}
