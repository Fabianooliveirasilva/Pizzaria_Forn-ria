"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export interface Slide {
  id: string;
  tag: string;
  title: string;
  text: string;
  imageUrl: string;
  priceCents?: number;
  regularCents?: number | null;
  href?: string;
  cta?: string;
}

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const DELAY = 6_000;

/**
 * Carrossel acessível: troca sozinho a cada 6 s, para ao passar o mouse, ao focar ou com o botão de pausa
 * (WCAG 2.2.2), e não troca sozinho para quem pediu menos movimento.
 */
export function PromoCarousel({ slides }: { slides: Slide[] }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [holding, setHolding] = useState(false);
  const [still, setStill] = useState(true);
  const touch = useRef<number | null>(null);
  const count = slides.length;
  const go = (index: number) => setCurrent((index + count) % count);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setStill(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const auto = count > 1 && !paused && !holding && !still;
  useEffect(() => {
    if (!auto) return;
    const timer = setTimeout(() => setCurrent((n) => (n + 1) % count), DELAY);
    return () => clearTimeout(timer);
  }, [auto, current, count]);

  if (count === 0) return null;

  return (
    <section
      aria-roledescription="carrossel"
      aria-label="Promoções e combos"
      className="relative overflow-clip bg-preto"
      onMouseEnter={() => setHolding(true)}
      onMouseLeave={() => setHolding(false)}
      onFocus={() => setHolding(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHolding(false)}
      onTouchStart={(e) => (touch.current = e.touches[0]!.clientX)}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const delta = e.changedTouches[0]!.clientX - touch.current;
        if (Math.abs(delta) > 50) go(current + (delta < 0 ? 1 : -1));
        touch.current = null;
      }}
    >
      <div className="flex transition-transform duration-700 ease-out motion-reduce:transition-none" style={{ transform: `translateX(-${current * 100}%)` }}>
        {slides.map((slide, index) => {
          const active = index === current;
          return (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} de ${count}: ${slide.title}`}
              aria-hidden={!active}
              inert={!active}
              className="relative isolate flex min-h-[min(70svh,36rem)] w-full shrink-0 flex-col justify-end text-farinha"
            >
              <Image src={slide.imageUrl} alt="" fill sizes="100vw" quality={70} className={`-z-10 object-cover transition-transform duration-[7000ms] ease-out ${active && !still ? "scale-105" : "scale-100"}`} />
              <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-preto via-preto/50 to-preto/10 md:bg-linear-to-r md:via-preto/40 md:to-preto/0" />
              <div className="mx-auto w-full max-w-7xl px-5 pt-16 pb-28 md:pb-24">
                <p className="w-fit rounded-full bg-ouro px-3 py-1 text-sm font-semibold text-preto">{slide.tag}</p>
                <h2 className="mt-4 max-w-[16ch] font-display text-[clamp(2.5rem,6vw,5rem)] leading-none font-medium">{slide.title}</h2>
                <p className="mt-4 max-w-md text-lg leading-relaxed text-farinha/85">{slide.text}</p>
                {slide.priceCents !== undefined && (
                  <p className="mt-5 flex flex-wrap items-baseline gap-x-4 tabular-nums">
                    <span className="text-4xl font-semibold sm:text-5xl">{brl.format(slide.priceCents / 100)}</span>
                    {slide.regularCents && slide.regularCents > slide.priceCents && (
                      <span className="text-farinha/70">
                        separado <s>{brl.format(slide.regularCents / 100)}</s>
                      </span>
                    )}
                  </p>
                )}
                {slide.href && (
                  <Link href={slide.href} className="mt-6 inline-flex min-h-12 items-center rounded-full bg-farinha px-7 font-semibold text-preto hover:bg-salvia">
                    {slide.cta}
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <div className="absolute inset-x-0 bottom-0">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 pb-6 text-farinha">
            <div className="flex items-center gap-1">
              {slides.map((slide, index) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => go(index)}
                  aria-label={`Mostrar ${index + 1} de ${count}: ${slide.title}`}
                  aria-current={index === current}
                  className="group/dot grid size-11 cursor-pointer place-items-center"
                >
                  <span className={`block h-1 rounded-full transition-all ${index === current ? "w-8 bg-farinha" : "w-4 bg-farinha/40 group-hover/dot:bg-farinha/70"}`} />
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <ControlButton label="Anterior" onClick={() => go(current - 1)} path="M15 5 8 12l7 7" />
              {!still && (
                <ControlButton label={paused ? "Retomar" : "Pausar"} onClick={() => setPaused(!paused)} path={paused ? "M8 5v14l11-7Z" : "M8 5v14M16 5v14"} />
              )}
              <ControlButton label="Próximo" onClick={() => go(current + 1)} path="m9 5 7 7-7 7" />
            </div>
          </div>
        </div>
      )}
      <p className="sr-only" aria-live={auto ? "off" : "polite"}>
        {slides[current]!.title}
      </p>
    </section>
  );
}

function ControlButton({ label, onClick, path }: { label: string; onClick: () => void; path: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="grid size-11 cursor-pointer place-items-center rounded-full border border-farinha/50 bg-preto/40 backdrop-blur-sm hover:border-farinha">
      <svg viewBox="0 0 24 24" aria-hidden className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d={path} />
      </svg>
    </button>
  );
}
