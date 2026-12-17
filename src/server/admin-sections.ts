/** Telas de cadastro do painel: campos, e o resumo que aparece na lista. */
import type { PrismaClient } from "@/generated/prisma/client";
import type { Field } from "@/components/admin/fields";
import { formatBRL } from "@/lib/money";
import { toppingKeys, toppingLabels } from "@/lib/toppings";
import { resources } from "./admin-resources";

type Row = Record<string, unknown> & { id: string };

interface Section {
  title: string;
  noun: string;
  resource: string;
  fields: (db: PrismaClient) => Promise<Field[]> | Field[];
  describe: (row: Row) => [string, string];
}

const name: Field = { key: "name", label: "Nome", type: "text" };
const order: Field = { key: "sortOrder", label: "Ordem de exibição", type: "int" };
const active: Field = { key: "active", label: "Ativo", type: "bool" };
const state = (on: unknown) => (on ? "Ativo" : "Desativado");
const sizeColumns = (db: PrismaClient) => db.pizzaSize.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } });
const options = (rows: Array<{ id: string; name: string }>) => rows.map((r) => ({ value: r.id, label: r.name }));
const lowest = (prices: unknown) => {
  const values = Object.values(prices as Record<string, number>);
  return values.length ? `a partir de ${formatBRL(Math.min(...values))}` : "sem preço";
};

const DAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

export const sections: Record<string, Section> = {
  combos: {
    title: "Combos e promoções",
    noun: "combo",
    resource: "combos",
    fields: async (db) => [
      name,
      { key: "description", label: "Descrição", type: "textarea" },
      { key: "imageUrl", label: "Foto do carrossel (horizontal)", type: "image" },
      { key: "sizeId", label: "Tamanho da pizza", type: "select", options: options(await db.pizzaSize.findMany({ orderBy: { sortOrder: "asc" } })) },
      { key: "groupIds", label: "Grupos de sabores permitidos", type: "multi", options: options(await db.flavorGroup.findMany({ orderBy: { sortOrder: "asc" } })) },
      {
        key: "items",
        label: "Itens inclusos",
        type: "quantities",
        options: options(await db.product.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" } })),
        help: "Quantidade de cada item; 0 = não incluso.",
      },
      { key: "priceCents", label: "Preço do combo (R$)", type: "money" },
      {
        key: "days",
        label: "Dias da promoção",
        type: "multi",
        numeric: true,
        options: DAYS.map((label, value) => ({ value: String(value), label })),
        help: "Nenhum marcado = todos os dias.",
      },
      active,
      order,
    ],
    describe: (r) => [
      String(r.name),
      `${formatBRL(Number(r.priceCents))}, ${(r.days as number[]).length ? (r.days as number[]).map((d) => DAYS[d]).join(", ") : "todos os dias"}. ${state(r.active)}`,
    ],
  },
  sabores: {
    title: "Sabores",
    noun: "sabor",
    resource: "flavors",
    fields: async (db) => [
      name,
      { key: "ingredients", label: "Ingredientes", type: "textarea" },
      { key: "groupId", label: "Grupo", type: "select", options: options(await db.flavorGroup.findMany({ orderBy: { sortOrder: "asc" } })) },
      { key: "prices", label: "Preço por tamanho (R$)", type: "prices", sizes: await sizeColumns(db), help: "Deixe em branco o tamanho em que o sabor não é vendido." },
      { key: "imageUrl", label: "Foto vista de cima", type: "image" },
      { key: "isAvailable", label: "Disponível para pedir", type: "bool" },
      { key: "isFeatured", label: "Destaque na página inicial", type: "bool" },
      {
        key: "toppings",
        label: "Ingredientes da animação",
        type: "multi",
        options: toppingKeys.map((k) => ({ value: k, label: toppingLabels[k] })),
        help: "Marque a base (molho ou chocolate) e o que cai por cima.",
      },
      order,
    ],
    describe: (r) => [String(r.name), `${r.isAvailable ? "Disponível" : "Em falta"}, ${lowest(r.prices)}${r.isFeatured ? ", destaque" : ""}`],
  },
  grupos: {
    title: "Grupos de sabores",
    noun: "grupo",
    resource: "groups",
    fields: () => [name, order],
    describe: (r) => [String(r.name), `Ordem ${r.sortOrder}`],
  },
  tamanhos: {
    title: "Tamanhos",
    noun: "tamanho",
    resource: "sizes",
    fields: () => [
      name,
      { key: "diameterCm", label: "Diâmetro (cm)", type: "int" },
      { key: "slices", label: "Fatias", type: "int" },
      { key: "maxFlavors", label: "Máximo de sabores", type: "int", help: "De 1 a 4." },
      active,
      order,
    ],
    describe: (r) => [String(r.name), `${r.diameterCm} cm, ${r.slices} fatias, até ${r.maxFlavors} sabor(es). ${state(r.active)}`],
  },
  bordas: {
    title: "Bordas",
    noun: "borda",
    resource: "crusts",
    fields: async (db) => [name, { key: "prices", label: "Acréscimo por tamanho (R$)", type: "prices", sizes: await sizeColumns(db) }, active, order],
    describe: (r) => [String(r.name), `${state(r.active)}, ${lowest(r.prices)}`],
  },
  massas: {
    title: "Massas",
    noun: "massa",
    resource: "doughs",
    fields: () => [name, active, order],
    describe: (r) => [String(r.name), state(r.active)],
  },
  produtos: {
    title: "Produtos",
    noun: "produto",
    resource: "products",
    fields: async (db) => [
      name,
      { key: "description", label: "Descrição", type: "textarea" },
      { key: "priceCents", label: "Preço (R$)", type: "money" },
      { key: "categoryId", label: "Categoria", type: "select", options: options(await db.category.findMany({ orderBy: { sortOrder: "asc" } })) },
      { key: "imageUrl", label: "Foto", type: "image" },
      { key: "isAvailable", label: "Disponível para pedir", type: "bool" },
      order,
    ],
    describe: (r) => [String(r.name), `${formatBRL(Number(r.priceCents))}, ${r.isAvailable ? "disponível" : "em falta"}`],
  },
  categorias: {
    title: "Categorias",
    noun: "categoria",
    resource: "categories",
    fields: () => [name, active, order],
    describe: (r) => [String(r.name), state(r.active)],
  },
  cupons: {
    title: "Cupons",
    noun: "cupom",
    resource: "coupons",
    fields: () => [
      { key: "code", label: "Código", type: "text" },
      { key: "description", label: "Descrição", type: "text" },
      { key: "type", label: "Tipo", type: "select", options: [{ value: "PERCENT", label: "Percentual" }, { value: "FIXED", label: "Valor fixo" }] },
      { key: "value", label: "Desconto", type: "couponValue", help: "Percentual (1 a 100) ou valor em reais, conforme o tipo." },
      { key: "minOrderCents", label: "Subtotal mínimo (R$)", type: "money" },
      { key: "maxUses", label: "Limite de usos (vazio = sem limite)", type: "optionalInt" },
      { key: "startsAt", label: "Começa em (opcional)", type: "datetime" },
      { key: "expiresAt", label: "Termina em (opcional)", type: "datetime" },
      { key: "isPublic", label: "Divulgar na página inicial", type: "bool" },
      active,
    ],
    describe: (r) => [
      String(r.code),
      `${r.type === "PERCENT" ? `${r.value}%` : formatBRL(Number(r.value))}, ${r.usesCount} uso(s)${r.maxUses ? ` de ${r.maxUses}` : ""}. ${state(r.active)}`,
    ],
  },
  entrega: {
    title: "Áreas de entrega",
    noun: "área",
    resource: "zones",
    fields: () => [
      name,
      { key: "neighborhoods", label: "Bairros", type: "list", help: "Um por linha." },
      { key: "feeCents", label: "Taxa (R$)", type: "money" },
      { key: "etaMinutes", label: "Tempo estimado (minutos)", type: "int" },
      active,
    ],
    describe: (r) => [String(r.name), `${formatBRL(Number(r.feeCents))}, ${(r.neighborhoods as string[]).join(", ")}. ${state(r.active)}`],
  },
};

export async function loadSection(db: PrismaClient, section: Section) {
  const resource = resources[section.resource]!;
  const [fields, records] = await Promise.all([section.fields(db), resource.list(db)]);
  return {
    fields,
    removable: Boolean(resource.remove),
    rows: records.map((record) => {
      const [title, summary] = section.describe(record);
      // datas viram texto ao cruzar para o navegador
      return { id: record.id, title, summary, record: JSON.parse(JSON.stringify(record)) as Record<string, unknown> };
    }),
  };
}
