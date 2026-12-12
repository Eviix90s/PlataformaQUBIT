import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import icono from "@/app/icon.png";
import { TITULO } from "./compartido";

// Sin `titulo`, el título lo pone el contenido (así no se muestra junto a un mensaje de error).
export default function PaginaRegreso({ titulo, children }: { titulo?: string; children: ReactNode }) {
  return (
    <main className="tema-claro flex flex-1 flex-col items-center justify-center bg-bg px-6 py-12 text-text">
      <div className="w-full max-w-[400px]">
        <Link
          href="/"
          className="mb-8 flex w-fit items-center gap-[11px] rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Image src={icono} alt="" width={38} height={38} className="size-[38px] rounded-[25%] ring-1 ring-border" />
          <span className="text-base font-bold tracking-[-0.2px]">QUBIT</span>
        </Link>
        {titulo && <h1 className={TITULO}>{titulo}</h1>}
        {children}
      </div>
    </main>
  );
}
