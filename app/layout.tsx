import type { Metadata } from "next";
import { Instrument_Sans } from "next/font/google";
import { SCRIPT_CONFIG } from "@/lib/config";
import { indiceModulos } from "@/lib/contenido/cargar";
import { ProveedorCuenta } from "@/lib/cuenta/contexto";
import { ProveedorProgreso } from "@/lib/progreso/contexto";
import "./globals.css";

// Misma familia en títulos y texto (decisión de diseño, 2026-12-09).
const instrument = Instrument_Sans({ variable: "--font-instrument", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "QUBIT",
  description: "Plataforma educativa para docentes del TecNM campus Tlalnepantla.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-MX" className={`${instrument.variable} light`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_CONFIG }} />
      </head>
      <body className="flex min-h-dvh flex-col bg-bg text-text antialiased">
        <ProveedorCuenta>
          <ProveedorProgreso indice={indiceModulos()}>
            {children}
          </ProveedorProgreso>
        </ProveedorCuenta>
      </body>
    </html>
  );
}
