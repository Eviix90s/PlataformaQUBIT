import type { HTMLAttributes } from "react";

// Etiqueta neutra (borde y texto grises) con un punto verde; también es la píldora de nivel y XP.
export default function Pildora({ className = "", children, ...resto }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      {...resto}
      className={`inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3 py-1 text-xs font-semibold text-text-2 ${className}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-logro" />
      <span>{children}</span>
    </span>
  );
}
