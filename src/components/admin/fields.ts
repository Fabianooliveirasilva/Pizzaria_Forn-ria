/** Conversões entre o que o banco guarda e o que a pessoa digita no painel. */
import { parseBRL } from "@/lib/money";

export type Field =
  | { key: string; label: string; type: "text" | "textarea" | "int" | "optionalInt" | "money" | "bool" | "list" | "image" | "datetime" | "couponValue"; help?: string }
  | { key: string; label: string; type: "select"; options: Array<{ value: string; label: string }>; help?: string }
  | { key: string; label: string; type: "prices"; sizes: Array<{ id: string; name: string }>; help?: string }
  | { key: string; label: string; type: "multi"; options: Array<{ value: string; label: string }>; numeric?: boolean; help?: string }
  | { key: string; label: string; type: "quantities"; options: Array<{ value: string; label: string }>; help?: string };

export type Draft = Record<string, unknown>;

const reais = (cents: unknown) => (typeof cents === "number" ? (cents / 100).toFixed(2).replace(".", ",") : "");
// São Paulo está fixo em UTC-3 (sem horário de verão)
const localDate = (iso: unknown) => (typeof iso === "string" ? new Date(Date.parse(iso) - 3 * 3_600_000).toISOString().slice(0, 16) : "");

export function toDraft(fields: Field[], record?: Record<string, unknown>): Draft {
  return Object.fromEntries(
    fields.map((field) => {
      const value = record?.[field.key];
      switch (field.type) {
        case "bool":
          return [field.key, record ? Boolean(value) : field.key !== "isFeatured" && field.key !== "isPublic"];
        case "money":
          return [field.key, reais(value)];
        case "couponValue":
          return [field.key, record?.type === "FIXED" ? reais(value) : String(value ?? "")];
        case "prices": {
          const prices = (value ?? {}) as Record<string, number>;
          return [field.key, Object.fromEntries(field.sizes.map((s) => [s.id, reais(prices[s.id])]))];
        }
        case "list":
          return [field.key, Array.isArray(value) ? value.join("\n") : ""];
        case "multi":
          return [field.key, Array.isArray(value) ? value.map(String) : []];
        case "quantities": {
          const map = (value ?? {}) as Record<string, number>;
          return [field.key, Object.fromEntries(field.options.map((o) => [o.value, String(map[o.value] ?? 0)]))];
        }
        case "datetime":
          return [field.key, localDate(value)];
        case "image":
          return [field.key, value ?? null];
        case "select":
          return [field.key, value ?? field.options[0]?.value ?? ""];
        default:
          return [field.key, value == null ? (field.key === "sortOrder" ? "0" : "") : String(value)];
      }
    }),
  );
}

/** O que não puder ser lido vira NaN/texto, e o servidor responde com o erro no campo. */
const number = (text: unknown) => (String(text).trim() === "" ? Number.NaN : Number(text));

export function fromDraft(fields: Field[], draft: Draft): Record<string, unknown> {
  return Object.fromEntries(
    fields.map((field) => {
      const value = draft[field.key];
      switch (field.type) {
        case "int":
          return [field.key, number(value)];
        case "optionalInt":
          return [field.key, String(value).trim() === "" ? null : number(value)];
        case "money":
          return [field.key, parseBRL(String(value)) ?? null];
        case "couponValue":
          return [field.key, (draft.type === "FIXED" ? parseBRL(String(value)) : number(value)) ?? null];
        case "prices":
          // tamanho sem preço = sabor não vendido nele
          return [
            field.key,
            Object.fromEntries(
              Object.entries(value as Record<string, string>).flatMap(([id, text]) => {
                if (text.trim() === "") return [];
                return [[id, parseBRL(text) ?? -1]];
              }),
            ),
          ];
        case "multi":
          return [field.key, field.numeric ? (value as string[]).map(Number) : value];
        case "quantities":
          return [field.key, Object.fromEntries(Object.entries(value as Record<string, string>).map(([k, v]) => [k, number(v || "0")]))];
        case "list":
          return [field.key, String(value).split(/[\n,]/).map((s) => s.trim()).filter(Boolean)];
        case "datetime":
          return [field.key, value ? `${value}:00-03:00` : null];
        default:
          return [field.key, value];
      }
    }),
  );
}
