"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Field } from "@/components/cart/field";
import { formatBRL } from "@/lib/money";
import { statusLabel } from "@/lib/order-status";
import { type AddressInput, address as addressSchema, profile as profileSchema } from "@/schemas/account";
import type { SavedAddress } from "@/server/addresses";
import type { listOrders } from "@/server/orders";
import { authClient } from "./auth-form";

type Order = Awaited<ReturnType<typeof listOrders>>[number];

const button = "min-h-11 cursor-pointer rounded-full border border-farinha/40 px-5 text-sm font-semibold hover:border-farinha disabled:opacity-45";
const heading = "mb-4 font-display text-3xl";

/** Chamada à API da conta; devolve a mensagem de erro, se houver. */
async function send(url: string, method: string, body?: unknown): Promise<string> {
  const response = await fetch(url, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  }).catch(() => null);
  if (response?.ok) return "";
  const data = await response?.json().catch(() => null);
  return data?.error?.message ?? "Não foi possível salvar. Tente de novo.";
}

export function AccountClient({
  user,
  addresses,
  orders,
  neighborhoods,
}: {
  user: { name: string; email: string; phone: string };
  addresses: SavedAddress[];
  orders: Order[];
  neighborhoods: string[];
}) {
  return (
    <div className="grid gap-14 lg:grid-cols-2">
      <section aria-labelledby="pedidos-titulo" className="lg:col-span-2">
        <h2 id="pedidos-titulo" className={heading}>
          Seus pedidos
        </h2>
        {orders.length === 0 ? (
          <p className="text-cinza">Você ainda não fez nenhum pedido com esta conta.</p>
        ) : (
          <ul>
            {orders.map((order) => (
              <li key={order.token} className="flex flex-wrap items-center justify-between gap-3 border-b border-farinha/15 py-3">
                <Link href={`/pedido/${order.token}`} className="min-h-11 content-center font-semibold underline underline-offset-4">
                  Pedido número {order.number}
                </Link>
                <span className="text-cinza">{new Date(order.createdAt).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}</span>
                <span>{statusLabel(order.status, order.fulfillment)}</span>
                <span className="tabular-nums">{formatBRL(order.totalCents)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Profile user={user} />
      <Addresses addresses={addresses} neighborhoods={neighborhoods} />
    </div>
  );
}

function Profile({ user }: { user: { name: string; email: string; phone: string } }) {
  const [message, setMessage] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(profileSchema), defaultValues: { name: user.name, phone: user.phone } });

  return (
    <section aria-labelledby="dados-titulo">
      <h2 id="dados-titulo" className={heading}>
        Seus dados
      </h2>
      <p className="mb-4 text-cinza">{user.email}</p>
      <form
        noValidate
        onSubmit={handleSubmit(async (values) => setMessage((await send("/api/me", "PATCH", values)) || "Dados salvos."))}
        className="grid gap-4"
      >
        <Field label="Nome" error={errors.name?.message}>
          {(p) => <input {...p} {...register("name")} autoComplete="name" />}
        </Field>
        <Field label="Telefone com DDD" error={errors.phone?.message}>
          {(p) => <input {...p} {...register("phone")} type="tel" autoComplete="tel" />}
        </Field>
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" disabled={isSubmitting} className={button}>
            Salvar dados
          </button>
          <span role="status">{message}</span>
        </div>
      </form>
      <button
        type="button"
        className="mt-8 min-h-11 cursor-pointer underline underline-offset-4"
        onClick={async () => {
          await authClient.signOut();
          // recarga completa de propósito: descarta da memória as páginas vistas com a sessão
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.assign("/");
        }}
      >
        Sair da conta
      </button>
    </section>
  );
}

const emptyAddress: AddressInput = { label: "", street: "", number: "", complement: "", neighborhood: "", reference: "" };

function Addresses({ addresses, neighborhoods }: { addresses: SavedAddress[]; neighborhoods: string[] }) {
  const router = useRouter();
  /** null = formulário fechado; "" = novo endereço. */
  const [editing, setEditing] = useState<string | null>(null);
  const [problem, setProblem] = useState("");
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddressInput>({ resolver: zodResolver(addressSchema), defaultValues: emptyAddress });

  function open(saved?: SavedAddress) {
    setProblem("");
    reset(saved ? { ...saved, complement: saved.complement ?? "", reference: saved.reference ?? "" } : emptyAddress);
    setEditing(saved?.id ?? "");
  }

  async function finish(work: Promise<string>) {
    const error = await work;
    setProblem(error);
    if (!error) {
      setEditing(null);
      router.refresh();
    }
  }

  return (
    <section aria-labelledby="enderecos-titulo">
      <h2 id="enderecos-titulo" className={heading}>
        Endereços
      </h2>
      <ul>
        {addresses.map((saved) => (
          <li key={saved.id} className="border-b border-farinha/15 py-3">
            <p className="font-semibold">{saved.label}</p>
            <p className="text-cinza">
              {saved.street}, {saved.number}, {saved.neighborhood}
            </p>
            <div className="flex gap-5">
              <button type="button" className="min-h-11 cursor-pointer underline underline-offset-4" onClick={() => open(saved)}>
                Editar<span className="sr-only"> {saved.label}</span>
              </button>
              <button
                type="button"
                className="min-h-11 cursor-pointer underline underline-offset-4"
                onClick={() => finish(send(`/api/me/addresses/${saved.id}`, "DELETE"))}
              >
                Excluir<span className="sr-only"> {saved.label}</span>
              </button>
            </div>
          </li>
        ))}
      </ul>

      {problem && (
        <p role="alert" className="mt-3 text-ouro">
          {problem}
        </p>
      )}

      {editing === null ? (
        <button type="button" className={`${button} mt-4`} onClick={() => open()}>
          Adicionar endereço
        </button>
      ) : (
        <form
          noValidate
          aria-label={editing ? "Editar endereço" : "Novo endereço"}
          className="mt-6 grid gap-4"
          onSubmit={handleSubmit((values) =>
            finish(editing ? send(`/api/me/addresses/${editing}`, "PATCH", values) : send("/api/me/addresses", "POST", values)),
          )}
        >
          <Field label="Nome do endereço" error={errors.label?.message}>
            {(p) => <input {...p} {...register("label")} />}
          </Field>
          <Field label="Bairro" error={errors.neighborhood?.message}>
            {(p) => (
              <select {...p} {...register("neighborhood")}>
                <option value="">Escolha o bairro</option>
                {neighborhoods.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Rua" error={errors.street?.message}>
            {(p) => <input {...p} {...register("street")} />}
          </Field>
          <Field label="Número" error={errors.number?.message}>
            {(p) => <input {...p} {...register("number")} />}
          </Field>
          <Field label="Complemento (opcional)">{(p) => <input {...p} {...register("complement")} />}</Field>
          <Field label="Ponto de referência (opcional)">{(p) => <input {...p} {...register("reference")} />}</Field>
          <div className="flex gap-3">
            <button type="submit" disabled={isSubmitting} className={button}>
              Salvar endereço
            </button>
            <button type="button" className="min-h-11 cursor-pointer underline underline-offset-4" onClick={() => setEditing(null)}>
              Cancelar
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
