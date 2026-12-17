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
