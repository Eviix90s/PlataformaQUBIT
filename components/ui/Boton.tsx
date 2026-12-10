import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from "react";

const variantes = {
  primario: "bg-primario text-on-primario hover:opacity-90",
  secundario: "border border-border bg-surface text-text hover:bg-surface-2",
  fantasma: "text-text-2 hover:bg-surface-2 hover:text-text",
};

type Base = { variante?: keyof typeof variantes };
type PropsBoton = Base & ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };
type PropsEnlace = Base & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

export default function Boton(props: PropsBoton | PropsEnlace) {
  const { variante = "primario", className = "", ...resto } = props;
  const clases = `inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${variantes[variante]} ${className}`;
  if (resto.href !== undefined) {
    return <Link {...(resto as AnchorHTMLAttributes<HTMLAnchorElement> & { href: string })} className={clases} />;
  }
  return <button type="button" {...(resto as ButtonHTMLAttributes<HTMLButtonElement>)} className={clases} />;
}
