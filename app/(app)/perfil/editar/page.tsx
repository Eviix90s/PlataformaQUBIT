import type { Metadata } from "next";
import EditarPerfil from "@/components/perfil/EditarPerfil";

export const metadata: Metadata = { title: "Editar perfil — QUBIT" };

export default function PaginaEditarPerfil() {
  return (
    <main className="mx-auto w-full max-w-[1760px] px-4 pt-6 pb-16 md:px-8 xl:px-12">
      <h1 className="mb-2 font-display text-2xl font-semibold tracking-tight">Editar perfil</h1>
      <p className="mb-6 text-sm text-text-2">Por ahora tu perfil se guarda solo en este navegador. Cuando la plataforma tenga cuentas, será tu perfil público.</p>
      <EditarPerfil />
    </main>
  );
}
