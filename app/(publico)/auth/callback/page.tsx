import type { Metadata } from "next";
import PaginaRegreso from "@/components/cuenta/PaginaRegreso";
import Regreso from "@/components/cuenta/Regreso";

export const metadata: Metadata = { title: "Entrar — QUBIT" };

export default function Callback() {
  // El título lo pone Regreso solo mientras espera: no aparece junto a un error.
  return (
    <PaginaRegreso>
      <Regreso />
    </PaginaRegreso>
  );
}
