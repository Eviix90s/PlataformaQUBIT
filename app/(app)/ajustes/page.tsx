import type { Metadata } from "next";
import PestanasAjustes from "@/components/perfil/PestanasAjustes";

export const metadata: Metadata = { title: "Ajustes — QUBIT" };

export default function PaginaAjustes() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-6 pb-16 md:px-8">
      <h1 className="mb-6 font-display text-2xl font-semibold tracking-tight">Ajustes</h1>
      <PestanasAjustes />
    </main>
  );
}
