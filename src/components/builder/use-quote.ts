"use client";

import { useEffect, useState } from "react";

export interface Quote {
  unitPriceCents: number;
  crustPriceCents: number;
  crustName: string | null;
  flavors: Array<{ flavorId: string; name: string; priceCents: number }>;
  pricingMode: "AVERAGE" | "HIGHEST";
}

export interface QuoteItem {
  sizeId: string;
  doughId: string;
  crustId: string | null;
  flavorIds: string[];
  quantity: number;
}

type Result = { key: string; quote?: Quote; error?: string };

/** Pede o preço ao servidor a cada mudança; respostas antigas são descartadas. */
export function useQuote(item: QuoteItem | null) {
  const key = item ? JSON.stringify({ items: [item] }) : "";
  const [result, setResult] = useState<Result>({ key: "" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    fetch("/api/cart/quote", { method: "POST", body: key, signal: controller.signal, headers: { "Content-Type": "application/json" } })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error?.message);
        setResult({ key, quote: { ...data.items[0], pricingMode: data.pricingMode } });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = error instanceof Error && error.message && !(error instanceof TypeError) ? error.message : null;
        setResult({ key, error: message ?? "Não foi possível calcular o preço." });
      });
    return () => controller.abort();
  }, [key, attempt]);

  const current = key !== "" && result.key === key;
  return {
    loading: key !== "" && !current,
    quote: current ? result.quote : undefined,
    error: current ? result.error : undefined,
    retry: () => {
      setResult({ key: "" });
      setAttempt((n) => n + 1);
    },
  };
}
