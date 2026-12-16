import { describe, expect, it } from "vitest";
import { describeStatus, type OpeningWindow, parseOpeningHours, weeklyHours } from "@/server/hours";

// terça a domingo, 18h às 23h30
const hours: OpeningWindow[] = [0, 2, 3, 4, 5, 6].map((day) => ({ day, open: "18:00", close: "23:30" }));
/** Horário de São Paulo (UTC-3). 2026-12-15 é uma terça-feira. */
const at = (day: number, time: string) => new Date(`2026-12-${day}T${time}:00-03:00`);

describe("describeStatus", () => {
  it.each([
    ["durante o expediente", at(15, "20:00"), true, "Aberto agora, fecha às 23:30"],
    ["no minuto da abertura", at(15, "18:00"), true, "Aberto agora, fecha às 23:30"],
    ["no minuto do fechamento", at(15, "23:30"), false, "Fechado, abre amanhã às 18:00"],
    ["antes de abrir", at(15, "10:00"), false, "Fechado, abre hoje às 18:00"],
    ["no dia sem expediente", at(14, "20:00"), false, "Fechado, abre amanhã às 18:00"],
    ["domingo à noite, pula a segunda", at(20, "23:45"), false, "Fechado, abre terça às 18:00"],
  ])("%s", (_name, date, open, label) => {
    expect(describeStatus(date, hours, true)).toEqual({ open, label });
  });

  it("usa o fuso de São Paulo, não o do servidor", () => {
    expect(describeStatus(new Date("2026-12-15T21:00:00Z"), hours, true).open).toBe(true);
    expect(describeStatus(new Date("2026-12-15T20:59:00Z"), hours, true).open).toBe(false);
  });

  it("entende expediente que passa da meia-noite", () => {
    const late = [{ day: 2, open: "18:00", close: "01:00" }];
    expect(describeStatus(at(16, "00:30"), late, true)).toEqual({ open: true, label: "Aberto agora, fecha às 01:00" });
    expect(describeStatus(at(16, "01:00"), late, true).open).toBe(false);
  });

  it("respeita a pausa de pedidos e a falta de horários", () => {
    expect(describeStatus(at(15, "20:00"), hours, false)).toEqual({ open: false, label: "Pedidos pausados no momento" });
    expect(describeStatus(at(15, "20:00"), [], true)).toEqual({ open: false, label: "Fechado" });
  });
});

describe("horários do banco", () => {
  it("descarta um JSON fora do formato", () => {
    expect(parseOpeningHours(hours)).toEqual(hours);
    expect(parseOpeningHours([{ day: 7, open: "18:00", close: "23:00" }])).toEqual([]);
    expect(parseOpeningHours("18h")).toEqual([]);
  });

  it("monta a tabela da semana começando na segunda", () => {
    const week = weeklyHours(hours);
    expect(week[0]).toEqual({ day: "Segunda", hours: "Fechado" });
    expect(week[1]).toEqual({ day: "Terça", hours: "18:00 às 23:30" });
    expect(week[6]!.day).toBe("Domingo");
  });
});
