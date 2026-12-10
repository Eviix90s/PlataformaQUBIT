"use client";

import { useState } from "react";
import Tarjeta from "@/components/ui/Tarjeta";
import Ajustes from "./Ajustes";

const PESTANAS = [
  { id: "apariencia", nombre: "Apariencia" },
  { id: "notificaciones", nombre: "Notificaciones" },
  { id: "cuenta", nombre: "Cuenta" },
] as const;
type Id = (typeof PESTANAS)[number]["id"];

const PRONTO: Record<Exclude<Id, "apariencia">, string> = {
  notificaciones: "Podrás recibir un correo diario o semanal con las novedades y los eventos cercanos. Llegará cuando la plataforma tenga cuentas.",
  cuenta: "Aquí verás tu nombre de usuario y tu correo cuando la plataforma tenga inicio de sesión.",
};

export default function PestanasAjustes() {
  const [activa, setActiva] = useState<Id>("apariencia");
  return (
    <>
      <div role="tablist" aria-label="Secciones de ajustes" className="mb-6 flex flex-wrap gap-1 border-b border-border">
        {PESTANAS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            id={`pestana-${p.id}`}
            aria-selected={activa === p.id}
            aria-controls={`panel-${p.id}`}
            onClick={() => setActiva(p.id)}
            className={`-mb-px min-h-10 border-b-2 px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              activa === p.id ? "border-accent text-text" : "border-transparent text-text-2 hover:text-text"
            }`}
          >
            {p.nombre}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${activa}`} aria-labelledby={`pestana-${activa}`}>
        {activa === "apariencia" ? (
          <Ajustes />
        ) : (
          <Tarjeta>
            <p className="text-[10px] font-bold uppercase tracking-wider text-text-3">Próximamente</p>
            <p className="mt-2 text-sm text-text-2">{PRONTO[activa]}</p>
          </Tarjeta>
        )}
      </div>
    </>
  );
}
