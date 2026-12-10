import type { HTMLAttributes } from "react";

type Props = Omit<HTMLAttributes<HTMLDivElement>, "role"> & { value: number; etiqueta: string };

export default function BarraProgreso({ value, etiqueta, className = "", ...resto }: Props) {
  const v = Math.min(100, Math.max(0, value || 0)); // NaN (p. ej. 0/0) cuenta como 0
  return (
    <div
      {...resto}
      role="progressbar"
      aria-label={etiqueta}
      aria-valuenow={v}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`h-2 w-full overflow-hidden rounded-full bg-surface-2 ${className}`}
    >
      <div className="h-full rounded-full bg-logro" style={{ width: `${v}%` }} />
    </div>
  );
}
