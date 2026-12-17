import { unstable_rethrow } from "next/navigation";
import type { z } from "zod";
import { createRateLimiter } from "./rate-limit";

/** Envelope padrão da API: JSON sem cache e erros sem detalhes internos. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: Record<string, unknown>,
  ) {
    super(message);
  }
}

const MAX_BODY_CHARS = 16_000;
const headers = { "Cache-Control": "no-store" };

/** Só confia em X-Forwarded-For atrás de um proxy que o sobrescreve; sem isso o limite é global por rota. */
function clientKey(request: Request): string {
  if (process.env.TRUST_PROXY !== "true") return "global";
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "global";
}

/** Contra CSRF: escrita só a partir do próprio site. Clientes sem navegador não enviam Origin. */
function assertSameOrigin(request: Request): void {
  if (request.method === "GET" || request.method === "HEAD") return;
  const origin = request.headers.get("origin");
  const foreign =
    request.headers.get("sec-fetch-site") === "cross-site" ||
    (origin !== null && URL.parse(origin)?.host !== request.headers.get("host"));
  if (foreign) throw new ApiError(403, "FORBIDDEN_ORIGIN", "Origem não permitida.");
}

export async function readJson<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  const text = await request.text();
  if (text.length > MAX_BODY_CHARS) throw new ApiError(413, "TOO_LARGE", "Requisição grande demais.");
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new ApiError(400, "INVALID_JSON", "Requisição malformada.");
  }
  const result = schema.safeParse(body);
  if (!result.success) {
    const fields = Object.fromEntries(result.error.issues.map((issue) => [issue.path.join("."), issue.message]));
    throw new ApiError(422, "INVALID", "Dados inválidos.", { fields });
  }
  return result.data;
}

const fail = (status: number, code: string, message: string, extra: Record<string, string> = {}, details?: Record<string, unknown>) =>
  Response.json({ error: { code, message, details } }, { status, headers: { ...headers, ...extra } });

export function route<Context = unknown>(
  handler: (request?: Request, context?: Context) => Promise<unknown>,
  options: { limit?: number } = {},
) {
  const limiter = options.limit ? createRateLimiter({ limit: options.limit, windowMs: 60_000 }) : null;

  return async (request?: Request, context?: Context): Promise<Response> => {
    try {
      if (request) {
        const wait = limiter?.(clientKey(request));
        if (wait) return fail(429, "RATE_LIMITED", "Muitas tentativas. Aguarde um instante.", { "Retry-After": String(wait) });
        assertSameOrigin(request);
      }
      return Response.json(await handler(request, context), { headers });
    } catch (error) {
      unstable_rethrow(error);
      if (error instanceof ApiError) return fail(error.status, error.code, error.message, {}, error.details);
      console.error("Erro não tratado na API", error);
      return fail(500, "INTERNAL", "Não foi possível concluir. Tente novamente.");
    }
  };
}
