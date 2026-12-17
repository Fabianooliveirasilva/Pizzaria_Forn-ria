export type ApiResult = { ok: true; data: Record<string, unknown> } | { ok: false; message: string; fields: Record<string, string> };

export async function adminFetch(url: string, method: string, body?: unknown): Promise<ApiResult> {
  const form = body instanceof FormData;
  const response = await fetch(url, {
    method,
    body: body === undefined ? undefined : form ? body : JSON.stringify(body),
    headers: form || body === undefined ? undefined : { "Content-Type": "application/json" },
  }).catch(() => null);
  const data = await response?.json().catch(() => null);
  if (response?.ok) return { ok: true, data };
  return { ok: false, message: data?.error?.message ?? "Não foi possível salvar. Tente de novo.", fields: data?.error?.details?.fields ?? {} };
}

export const adminButton =
  "min-h-11 cursor-pointer rounded-lg border border-farinha/40 px-4 text-sm font-semibold hover:border-farinha disabled:opacity-45";
export const adminPrimary = "min-h-11 cursor-pointer rounded-lg bg-farinha px-5 text-sm font-semibold text-preto disabled:opacity-45";
