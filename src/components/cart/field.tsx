import { useId } from "react";

export const inputClass =
  "min-h-12 w-full rounded-lg border border-farinha/30 bg-preto px-3 aria-[invalid=true]:border-ouro";

/** Rótulo, controle e erro ligados para o leitor de tela. */
export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: (props: { id: string; className: string; "aria-invalid": boolean; "aria-describedby": string | undefined }) => React.ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-semibold">
        {label}
      </label>
      {children({ id, className: inputClass, "aria-invalid": Boolean(error), "aria-describedby": error ? `${id}-error` : undefined })}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-ouro">
          {error}
        </p>
      )}
    </div>
  );
}
