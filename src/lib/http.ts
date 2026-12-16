import { unstable_rethrow } from "next/navigation";

/** Envelope padrão da API: JSON sem cache e erros sem detalhes internos. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

const headers = { "Cache-Control": "no-store" };

export function route(handler: (request?: Request) => Promise<unknown>) {
  return async (request?: Request): Promise<Response> => {
    try {
      return Response.json(await handler(request), { headers });
    } catch (error) {
      unstable_rethrow(error);
      if (error instanceof ApiError) {
        return Response.json({ error: { code: error.code, message: error.message } }, { status: error.status, headers });
      }
      console.error("Erro não tratado na API", error);
      return Response.json(
        { error: { code: "INTERNAL", message: "Não foi possível concluir. Tente novamente." } },
        { status: 500, headers },
      );
    }
  };
}
