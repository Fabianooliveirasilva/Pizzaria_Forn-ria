"use client";

import { useEffect, useState } from "react";

export function CategoryNav({ items }: { items: Array<{ id: string; label: string }> }) {
  const [current, setCurrent] = useState(items[0]?.id);

  useEffect(() => {
    // a seção ativa é a que cruza a faixa logo abaixo da barra
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible) setCurrent(visible.target.id);
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );
    for (const { id } of items) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav aria-label="Categorias" className="sticky top-0 z-10 border-b border-farinha/15 bg-preto">
      <ul className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-5 py-3">
        {items.map((item) => (
          <li key={item.id} className="shrink-0">
            <a
              href={`#${item.id}`}
              aria-current={current === item.id ? "location" : undefined}
              className="flex min-h-11 items-center rounded-full border border-farinha/30 px-5 text-sm hover:border-farinha aria-[current=location]:border-farinha aria-[current=location]:bg-farinha aria-[current=location]:text-preto"
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
