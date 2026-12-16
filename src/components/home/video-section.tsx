"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Vídeo ambiente sem som. Só toca sozinho quando visível e sem pedido de movimento reduzido;
 * o botão de pausar está sempre disponível (WCAG 2.2.2).
 */
export function VideoSection() {
  const ref = useRef<HTMLVideoElement>(null);
  const pausedByUser = useRef(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !pausedByUser.current) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.35 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  function toggle() {
    const video = ref.current;
    if (!video) return;
    pausedByUser.current = !video.paused;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  }

  return (
    <section id="forno" aria-labelledby="forno-titulo" className="relative isolate overflow-hidden text-farinha">
      <video
        ref={ref}
        className="absolute inset-0 -z-10 size-full object-cover"
        muted
        loop
        playsInline
        preload="none"
        poster="/images/casa/forno-poster.webp"
        aria-label="Massa sendo preparada e aberta à mão, molho espalhado, forno a lenha e pizza servida"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      >
        <source src="/videos/forno.webm" type="video/webm" />
        <source src="/videos/forno.mp4" type="video/mp4" />
      </video>
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-preto via-preto/65 to-preto/30" />
      <div className="mx-auto flex min-h-[80svh] max-w-7xl flex-col justify-end px-5 py-14">
        <h2 id="forno-titulo" className="max-w-[14ch] font-display text-[clamp(2.75rem,7vw,6rem)] leading-none font-medium">
          Primeiro o tempo, depois o fogo.
        </h2>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
          <p className="max-w-md leading-relaxed">
            A massa descansa devagar antes de ser aberta à mão. No forno a lenha, a borda cresce e ganha as manchas
            escuras que são a marca do fogo direto.
          </p>
          <button
            type="button"
            onClick={toggle}
            className="min-h-11 cursor-pointer rounded-full border border-farinha/50 bg-preto/50 px-5 text-sm font-semibold hover:border-farinha"
          >
            {playing ? "Pausar vídeo" : "Reproduzir vídeo"}
          </button>
        </div>
      </div>
    </section>
  );
}
