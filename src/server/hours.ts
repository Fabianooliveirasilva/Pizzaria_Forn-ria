/** Horário de funcionamento em America/Sao_Paulo. Fechar "antes" de abrir significa depois da meia-noite. */
import { z } from "zod";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const openingWindows = z.array(z.object({ day: z.int().min(0).max(6), open: time, close: time })).max(21);
const windows = openingWindows;

export type OpeningWindow = z.infer<typeof windows>[number];

const DAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const WEEK_FROM_MONDAY = [1, 2, 3, 4, 5, 6, 0];

export function parseOpeningHours(value: unknown): OpeningWindow[] {
  const result = windows.safeParse(value);
  return result.success ? result.data : [];
}

const clock = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Sao_Paulo",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function localNow(date: Date) {
  const parts = Object.fromEntries(clock.formatToParts(date).map((p) => [p.type, p.value]));
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday!);
  return { day, time: `${parts.hour}:${parts.minute}` };
}

export function describeStatus(date: Date, hours: OpeningWindow[], acceptsOrders: boolean) {
  if (!acceptsOrders) return { open: false, label: "Pedidos pausados no momento" };

  // "HH:MM" com zero à esquerda pode ser comparado como texto
  const now = localNow(date);
  const yesterday = (now.day + 6) % 7;
  const current = hours.find(({ day, open, close }) =>
    close > open
      ? day === now.day && now.time >= open && now.time < close
      : (day === now.day && now.time >= open) || (day === yesterday && now.time < close),
  );
  if (current) return { open: true, label: `Aberto agora, fecha às ${current.close}` };

  for (let offset = 0; offset <= 7; offset++) {
    const day = (now.day + offset) % 7;
    const next = hours
      .filter((w) => w.day === day && (offset > 0 || w.open > now.time))
      .sort((a, b) => a.open.localeCompare(b.open))[0];
    if (next) {
      const when = offset === 0 ? "hoje" : offset === 1 ? "amanhã" : DAYS[day]!.toLowerCase();
      return { open: false, label: `Fechado, abre ${when} às ${next.open}` };
    }
  }
  return { open: false, label: "Fechado" };
}

export function weeklyHours(hours: OpeningWindow[]) {
  return WEEK_FROM_MONDAY.map((day) => ({
    day: DAYS[day]!,
    hours:
      hours
        .filter((w) => w.day === day)
        .sort((a, b) => a.open.localeCompare(b.open))
        .map((w) => `${w.open} às ${w.close}`)
        .join(" e ") || "Fechado",
  }));
}
