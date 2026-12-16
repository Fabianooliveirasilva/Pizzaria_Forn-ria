/** Opção de escolha sobre um controle nativo: teclado e leitor de tela funcionam sem código extra. */
export function OptionCard({
  title,
  detail,
  aside,
  ...input
}: { title: string; detail?: string; aside?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border border-farinha/25 px-4 py-3 transition-colors hover:border-farinha/70 has-checked:border-farinha has-checked:bg-farinha has-checked:text-preto has-disabled:cursor-not-allowed has-disabled:opacity-45 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ouro">
      <input {...input} className="size-4 shrink-0 accent-pomodoro focus-visible:outline-none" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        {detail && <span className="block text-sm opacity-80">{detail}</span>}
      </span>
      {aside && <span className="shrink-0 text-sm tabular-nums">{aside}</span>}
    </label>
  );
}
