export function PageTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-verde text-farinha">
      <h1 className="mx-auto max-w-7xl px-5 py-6 font-display text-4xl font-medium sm:text-5xl">{children}</h1>
    </div>
  );
}
