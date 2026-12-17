/** Janela fixa em memória: suficiente para uma instância. Devolve 0 ou os segundos até liberar. */
export function createRateLimiter({
  limit,
  windowMs,
  now = Date.now,
  maxKeys = 20_000,
}: {
  limit: number;
  windowMs: number;
  now?: () => number;
  maxKeys?: number;
}) {
  const windows = new Map<string, { count: number; resetsAt: number }>();

  const hit = (key: string): number => {
    const time = now();
    // descarta janelas vencidas; se ainda assim passar do teto (ataque com IPs forjados), recomeça do zero
    if (windows.size >= maxKeys) {
      for (const [k, w] of windows) if (w.resetsAt <= time) windows.delete(k);
      if (windows.size >= maxKeys) windows.clear();
    }
    let current = windows.get(key);
    if (!current || current.resetsAt <= time) {
      current = { count: 0, resetsAt: time + windowMs };
      windows.set(key, current);
    }
    current.count++;
    return current.count > limit ? Math.ceil((current.resetsAt - time) / 1000) : 0;
  };
  hit.size = () => windows.size;
  return hit;
}

/**
 * IP do cliente atrás de um proxy confiável: vale o ÚLTIMO valor de X-Forwarded-For, o que o próprio proxy
 * acrescentou. O primeiro é escrito pelo cliente e pode ser forjado. Sem proxy confiável, ninguém é identificado.
 */
export function clientIp(forwardedFor: string | null, trustProxy: boolean): string {
  if (!trustProxy) return "global";
  return forwardedFor?.split(",").at(-1)?.trim() || "global";
}
