import type { ReactNode } from "react";
import ModalNivel from "@/components/celebracion/ModalNivel";
import Cronometro from "@/components/ui/Cronometro";
import Encabezado from "@/components/ui/Encabezado";

// Páginas de la app (Tablero, Curso, Lección, Perfil) con encabezado y celebración de nivel; Entrar vive en (publico), en la raíz /.
export default function LayoutApp({ children }: { children: ReactNode }) {
  return (
    <>
      <Encabezado />
      {children}
      <ModalNivel />
      <Cronometro />
    </>
  );
}
