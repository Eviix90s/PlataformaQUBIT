import type { Metadata } from "next";
import NuevaContrasena from "@/components/cuenta/NuevaContrasena";
import PaginaRegreso from "@/components/cuenta/PaginaRegreso";

export const metadata: Metadata = { title: "Nueva contraseña — QUBIT" };

export default function NuevaContrasenaPagina() {
  return (
    <PaginaRegreso titulo="Nueva contraseña">
      <NuevaContrasena />
    </PaginaRegreso>
  );
}
