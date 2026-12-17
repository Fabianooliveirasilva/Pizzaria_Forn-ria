"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { inputClass } from "@/components/cart/field";
import { adminButton, adminFetch, adminPrimary } from "./api";
import { type Draft, type Field, fromDraft, toDraft } from "./fields";

export type Row = { id: string; title: string; summary: string; record: Record<string, unknown> };

export function ResourceManager({
  resource,
  noun,
  fields,
  rows,
  removable,
}: {
  resource: string;
  noun: string;
  fields: Field[];
  rows: Row[];
  removable: boolean;
}) {
  const router = useRouter();
  /** null = lista; "" = novo cadastro. */
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);

  function open(row?: Row) {
    setDraft(toDraft(fields, row?.record));
    setErrors({});
    setMessage("");
    setEditing(row?.id ?? "");
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const result = await adminFetch(`/api/admin/${resource}${editing ? `/${editing}` : ""}`, editing ? "PATCH" : "POST", fromDraft(fields, draft));
    setBusy(false);
    if (!result.ok) {
      setErrors(result.fields);
      setMessage(result.message);
      return;
    }
    setEditing(null);
    setMessage("Salvo.");
    router.refresh();
  }

  async function remove(id: string) {
    const result = await adminFetch(`/api/admin/${resource}/${id}`, "DELETE");
    setConfirming(null);
    setMessage(result.ok ? "Excluído." : result.message);
    if (result.ok) router.refresh();
  }

  if (editing !== null) {
    return (
      <form noValidate onSubmit={save} aria-label={editing ? `Editar ${noun}` : `Novo cadastro de ${noun}`} className="grid max-w-2xl gap-4">
        {fields.map((field) => (
          <Input
            key={field.key}
            field={field}
            value={draft[field.key]}
            error={errors[field.key] ?? Object.entries(errors).find(([k]) => k.startsWith(`${field.key}.`))?.[1]}
            onChange={(value) => setDraft((d) => ({ ...d, [field.key]: value }))}
          />
        ))}
        {message && (
          <p role="alert" className="text-ouro">
            {message}
          </p>
        )}
        <div className="flex gap-3">
          <button type="submit" disabled={busy} className={adminPrimary}>
            Salvar
          </button>
          <button type="button" className={adminButton} onClick={() => setEditing(null)}>
            Voltar
          </button>
        </div>
      </form>
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-4">
        <button type="button" className={adminPrimary} onClick={() => open()}>
          Cadastrar {noun}
        </button>
        <p role="status">{message}</p>
      </div>
      {rows.length === 0 && <p className="text-cinza">Nada cadastrado ainda.</p>}
      <ul>
        {rows.map((row) => (
          <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-farinha/15 py-3">
            <div className="min-w-0">
              <p className="font-semibold">{row.title}</p>
              <p className="text-sm text-cinza">{row.summary}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" className={adminButton} onClick={() => open(row)}>
                Editar<span className="sr-only"> {row.title}</span>
              </button>
              {removable &&
                (confirming === row.id ? (
                  <button type="button" className={`${adminButton} border-ouro text-ouro`} onClick={() => remove(row.id)}>
                    Confirmar exclusão<span className="sr-only"> de {row.title}</span>
                  </button>
                ) : (
                  <button type="button" className={adminButton} onClick={() => setConfirming(row.id)}>
                    Excluir<span className="sr-only"> {row.title}</span>
                  </button>
                ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Input({ field, value, error, onChange }: { field: Field; value: unknown; error?: string; onChange: (value: unknown) => void }) {
  const id = useId();
  const [uploadError, setUploadError] = useState("");
  const props = { id, className: inputClass, "aria-invalid": Boolean(error), "aria-describedby": error ? `${id}-error` : undefined };
  const errorText = error && (
    <p id={`${id}-error`} className="mt-1 text-sm text-ouro">
      {error}
    </p>
  );

  if (field.type === "bool") {
    return (
      <label className="flex min-h-11 items-center gap-3 font-semibold">
        <input type="checkbox" className="size-5 accent-pomodoro" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
        {field.label}
      </label>
    );
  }

  if (field.type === "multi") {
    const selected = value as string[];
    return (
      <fieldset>
        <legend className="mb-1 font-semibold">{field.label}</legend>
        {field.help && <p className="mb-2 text-sm text-cinza">{field.help}</p>}
        <div className="grid grid-cols-2 gap-x-4 sm:grid-cols-3">
          {field.options.map((option) => (
            <label key={option.value} className="flex min-h-11 items-center gap-2">
              <input
                type="checkbox"
                className="size-5 accent-pomodoro"
                checked={selected.includes(option.value)}
                onChange={(e) => onChange(e.target.checked ? [...selected, option.value] : selected.filter((v) => v !== option.value))}
              />
              {option.label}
            </label>
          ))}
        </div>
        {errorText}
      </fieldset>
    );
  }

  if (field.type === "quantities") {
    const map = value as Record<string, string>;
    return (
      <fieldset>
        <legend className="mb-1 font-semibold">{field.label}</legend>
        {field.help && <p className="mb-2 text-sm text-cinza">{field.help}</p>}
        <div className="grid gap-2 sm:grid-cols-2">
          {field.options.map((option) => (
            <label key={option.value} className="flex items-center gap-3 text-sm">
              <input className={`${inputClass} w-20!`} inputMode="numeric" value={map[option.value] ?? "0"} onChange={(e) => onChange({ ...map, [option.value]: e.target.value })} />
              {option.label}
            </label>
          ))}
        </div>
        {errorText}
      </fieldset>
    );
  }

  if (field.type === "prices") {
    const prices = value as Record<string, string>;
    return (
      <fieldset>
        <legend className="mb-1 font-semibold">{field.label}</legend>
        {field.help && <p className="mb-2 text-sm text-cinza">{field.help}</p>}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {field.sizes.map((size) => (
            <label key={size.id} className="text-sm">
              {size.name}
              <input className={inputClass} inputMode="decimal" value={prices[size.id] ?? ""} onChange={(e) => onChange({ ...prices, [size.id]: e.target.value })} />
            </label>
          ))}
        </div>
        {errorText}
      </fieldset>
    );
  }

  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-semibold">
        {field.label}
      </label>
      {field.type === "textarea" || field.type === "list" ? (
        <textarea {...props} className={`${inputClass} py-2`} rows={field.type === "list" ? 5 : 3} value={String(value)} onChange={(e) => onChange(e.target.value)} />
      ) : field.type === "select" ? (
        <select {...props} value={String(value)} onChange={(e) => onChange(e.target.value)}>
          {field.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : field.type === "image" ? (
        <div className="flex flex-wrap items-center gap-4">
          {typeof value === "string" && <Image src={value} alt="Imagem atual" width={96} height={96} className="rounded-full" />}
          <input
            id={id}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-describedby={error ? `${id}-error` : undefined}
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              const body = new FormData();
              body.set("file", file);
              const result = await adminFetch("/api/admin/uploads", "POST", body);
              setUploadError(result.ok ? "" : result.message);
              if (result.ok) onChange(result.data.url);
            }}
          />
          {typeof value === "string" && (
            <button type="button" className={adminButton} onClick={() => onChange(null)}>
              Remover imagem
            </button>
          )}
          {uploadError && (
            <p role="alert" className="text-sm text-ouro">
              {uploadError}
            </p>
          )}
        </div>
      ) : (
        <input
          {...props}
          type={field.type === "datetime" ? "datetime-local" : "text"}
          inputMode={field.type === "money" || field.type === "couponValue" ? "decimal" : field.type === "int" || field.type === "optionalInt" ? "numeric" : undefined}
          value={String(value)}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {field.help && <p className="mt-1 text-sm text-cinza">{field.help}</p>}
      {errorText}
    </div>
  );
}
