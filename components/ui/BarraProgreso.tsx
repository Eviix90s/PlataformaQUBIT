import type { HTMLAttributes } from "react";

/** fuego (1 a 3): el relleno arde con esa intensidad (racha del perfil); 0 o sin valor, barra normal. */
type Props = Omit<HTMLAttributes<HTMLDivElement>, "role"> & { value: number; etiqueta: string; fuego?: number };

export default function BarraProgreso({ value, etiqueta, className = "", fuego = 0, style, ...resto }: Props) {
  const v = Math.min(100, Math.max(0, value || 0)); // NaN (p. ej. 0/0) cuenta como 0
  return (
    <div
      {...resto}
      role="progressbar"
      aria-label={etiqueta}
      aria-valuenow={v}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`h-2 w-full overflow-hidden rounded-full bg-surface-2 ${fuego > 0 ? "barra-fuego" : ""} ${className}`}
      style={fuego > 0 ? { ...style, "--fuego": fuego } as React.CSSProperties : style}
    >
      <div className="h-full rounded-full bg-logro" style={{ width: `${v}%` }} />
    </div>
  );
}
