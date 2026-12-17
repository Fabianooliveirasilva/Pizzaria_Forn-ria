import { Prisma } from "@/generated/prisma/client";
import { ApiError } from "@/lib/http";

/** Violações de integridade viram respostas compreensíveis, sem detalhes do banco. */
export async function asCatalogWrite<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") throw new ApiError(409, "DUPLICATE", "Já existe um cadastro com esse nome ou código.");
      if (error.code === "P2025") throw new ApiError(404, "NOT_FOUND", "Cadastro não encontrado.");
      if (error.code === "P2003" || error.code === "P2014") {
        throw new ApiError(409, "IN_USE", "Há cadastros ligados a este item, ou uma referência inválida.");
      }
    }
    throw error;
  }
}
