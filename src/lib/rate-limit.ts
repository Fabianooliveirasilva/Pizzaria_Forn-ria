/** Janela fixa em memória: suficiente para uma instância. Devolve 0 ou os segundos até liberar. */
export function createRateLimiter({ limit, windowMs, now = Date.now }: { limit: number; windowMs: number; now?: () => number }) {
  const windows = new Map<string, { count: number; resetsAt: number }>();

  return (key: string): number => {
    const time = now();
    // descarta janelas vencidas antes de o mapa crescer demais
    if (windows.size > 10_000) {
      for (const [k, w] of windows) if (w.resetsAt <= time) windows.delete(k);
    }
    let current = windows.get(key);
    if (!current || current.resetsAt <= time) {
      current = { count: 0, resetsAt: time + windowMs };
      windows.set(key, current);
    }
    current.count++;
    return current.count > limit ? Math.ceil((current.resetsAt - time) / 1000) : 0;
  };
}
