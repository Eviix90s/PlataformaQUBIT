import type { HTMLAttributes } from "react";

export default function Tarjeta({ className = "", ...resto }: HTMLAttributes<HTMLDivElement>) {
  return <div {...resto} className={`rounded-lg border border-border bg-surface p-5 ${className}`} />;
}
