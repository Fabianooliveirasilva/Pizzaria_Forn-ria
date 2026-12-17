"use client";

import { useEffect, useState } from "react";
import type { QuoteRequest } from "@/schemas/quote";
import type { quoteCart } from "@/server/quote";

export type Quote = Omit<Awaited<ReturnType<typeof quoteCart>>, "couponId" | "zoneId">;

type Result = { key: string; quote?: Quote; error?: { message: string; item?: number } };

/** Pede o preço ao servidor a cada mudança; respostas antigas são descartadas. */
export function useQuote(request: QuoteRequest | null) {
  const key = request ? JSON.stringify(request) : "";
  const [result, setResult] = useState<Result>({ key: "" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    const failed = "Não foi possível calcular o preço.";
    fetch("/api/cart/quote", { method: "POST", body: key, signal: controller.signal, headers: { "Content-Type": "application/json" } })
      .then(async (response) => {
        const data = await response.json();
        setResult(
          response.ok
            ? { key, quote: data }
            : { key, error: { message: data.error?.message ?? failed, item: data.error?.details?.item } },
        );
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ key, error: { message: failed } });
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
