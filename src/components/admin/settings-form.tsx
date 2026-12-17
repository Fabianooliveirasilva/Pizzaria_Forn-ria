"use client";

import { useState } from "react";
import { inputClass } from "@/components/cart/field";
import { parseBRL } from "@/lib/money";
import type { OpeningWindow } from "@/server/hours";
import { adminFetch, adminPrimary } from "./api";

const DAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

export function SettingsForm({
  initial,
}: {
  initial: { acceptsOrders: boolean; minOrderCents: number; prepMinutes: number; pricingMode: "AVERAGE" | "HIGHEST"; openingHours: OpeningWindow[] };
}) {
  const [accepts, setAccepts] = useState(initial.acceptsOrders);
  const [minimum, setMinimum] = useState((initial.minOrderCents / 100).toFixed(2).replace(".", ","));
  const [prep, setPrep] = useState(String(initial.prepMinutes));
  const [mode, setMode] = useState(initial.pricingMode);
  const [days, setDays] = useState(() =>
    DAYS.map((_, day) => {
      const window = initial.openingHours.find((w) => w.day === day);
      return { active: Boolean(window), open: window?.open ?? "18:00", close: window?.close ?? "23:30" };
    }),
  );
  const [message, setMessage] = useState("");

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const result = await adminFetch("/api/admin/settings", "PUT", {
      acceptsOrders: accepts,
      minOrderCents: parseBRL(minimum) ?? null,
      prepMinutes: Number(prep),
      pricingMode: mode,
      openingHours: days.flatMap(({ active, open, close }, day) => (active ? [{ day, open, close }] : [])),
    });
    setMessage(result.ok ? "Configurações salvas." : result.message);
  }

  const setDay = (day: number, patch: Partial<(typeof days)[number]>) => setDays((all) => all.map((d, i) => (i === day ? { ...d, ...patch } : d)));

  return (
    <form onSubmit={save} className="grid max-w-xl gap-5">
      <label className="flex min-h-11 items-center gap-3 font-semibold">
        <input type="checkbox" className="size-5 accent-pomodoro" checked={accepts} onChange={(e) => setAccepts(e.target.checked)} />
        Aceitando pedidos
      </label>
      <label className="font-semibold">
        Pedido mínimo para entrega (R$)
        <input className={inputClass} inputMode="decimal" value={minimum} onChange={(e) => setMinimum(e.target.value)} />
      </label>
      <label className="font-semibold">
        Tempo de preparo (minutos)
        <input className={inputClass} inputMode="numeric" value={prep} onChange={(e) => setPrep(e.target.value)} />
      </label>
      <label className="font-semibold">
        Pizza com mais de um sabor
        <select className={inputClass} value={mode} onChange={(e) => setMode(e.target.value as "AVERAGE" | "HIGHEST")}>
          <option value="AVERAGE">Cobrar a média dos sabores</option>
          <option value="HIGHEST">Cobrar o sabor mais caro</option>
        </select>
      </label>
      <fieldset>
        <legend className="mb-2 font-semibold">Horário de funcionamento</legend>
        {days.map((d, day) => (
          <div key={day} className="flex flex-wrap items-center gap-3 py-1">
            <label className="flex min-h-11 w-32 items-center gap-2">
              <input type="checkbox" className="size-5 accent-pomodoro" checked={d.active} onChange={(e) => setDay(day, { active: e.target.checked })} />
              {DAYS[day]}
            </label>
            {d.active && (
              <>
                <input type="time" aria-label={`${DAYS[day]}: abre`} className={`${inputClass} w-32!`} value={d.open} onChange={(e) => setDay(day, { open: e.target.value })} />
                <input type="time" aria-label={`${DAYS[day]}: fecha`} className={`${inputClass} w-32!`} value={d.close} onChange={(e) => setDay(day, { close: e.target.value })} />
              </>
            )}
          </div>
        ))}
      </fieldset>
      <button type="submit" className={`${adminPrimary} w-fit`}>
        Salvar configurações
      </button>
      <p role="status">{message}</p>
    </form>
  );
}
