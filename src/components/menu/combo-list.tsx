import Image from "next/image";
import Link from "next/link";
import { formatBRL } from "@/lib/money";
import type { Menu } from "@/server/storefront";

const DAYS = ["domingos", "segundas", "terças", "quartas", "quintas", "sextas", "sábados"];

export const comboDays = (days: readonly number[]) =>
  days.length === 0 ? "Todos os dias" : `Às ${new Intl.ListFormat("pt-BR").format(days.map((d) => DAYS[d]!))}`;

export function ComboList({ combos }: { combos: Menu["combos"] }) {
  return (
    <ul className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
      {combos.map((combo, index) => (
        <li key={combo.id} className="overflow-hidden rounded-lg border border-farinha/15">
          {combo.imageUrl && (
            <div className="relative aspect-[16/9]">
              <Image
                src={combo.imageUrl}
                alt=""
                fill
                sizes="(min-width: 768px) 40rem, 100vw"
                quality={70}
                {...(index === 0 ? { preload: true, fetchPriority: "high" as const } : {})}
                className="object-cover"
              />
            </div>
          )}
          <div className="p-5">
            <p className="text-sm text-ouro">{comboDays(combo.days)}</p>
            <h3 className="mt-1 font-display text-3xl italic">{combo.name}</h3>
            <p className="mt-2 text-cinza">{combo.description}</p>
            {combo.includes.length > 0 && <p className="mt-1">Inclui {combo.includes.join(", ")}</p>}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <p className="tabular-nums">
                <span className="text-2xl font-semibold">{formatBRL(combo.priceCents)}</span>
                {combo.regularCents !== null && combo.regularCents > combo.priceCents && (
                  <span className="ml-3 text-sm text-cinza">
                    separado <s>{formatBRL(combo.regularCents)}</s>
                  </span>
                )}
              </p>
              {combo.today ? (
                <Link
                  href={`/montar?combo=${combo.slug}`}
                  aria-label={`Montar este combo: ${combo.name}`}
                  className="flex min-h-11 items-center rounded-full bg-farinha px-5 font-semibold text-preto hover:bg-salvia"
                >
                  Montar este combo
                </Link>
              ) : (
                <p className="text-sm text-cinza">Disponível {comboDays(combo.days).toLowerCase()}</p>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
