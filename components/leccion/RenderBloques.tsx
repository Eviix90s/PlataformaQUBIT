"use client";

import { Fragment, memo, useEffect, type ComponentType, type ReactNode } from "react";
import { CheckCircle2, Check } from "lucide-react";
import { REGISTRO, type PropsActividad } from "@/components/actividades/registro";
import BarraProgreso from "@/components/ui/BarraProgreso";
import Boton from "@/components/ui/Boton";
import { esActividad, type Bloque, type TipoActividad } from "@/lib/contenido/tipos";
import { useProgreso } from "@/lib/progreso/contexto";

type Props = {
  leccionKey: string;
  bloques: Bloque[];
  /** Bloques sin interacción ya pintados en el servidor (pintarSimples), por id de bloque. */
  simples: Record<string, ReactNode>;
};

type PropsItem = { id: string; bloque: Bloque; resuelta: boolean; registrar(id: string, correcto: boolean, pistas?: number): void };

/** memo: al cargar el progreso guardado o resolver otra actividad, esta no se vuelve a pintar. */
const Actividad = memo(function Actividad({ id, bloque, resuelta, registrar }: PropsItem) {
  const Componente = REGISTRO[bloque.discriminant as TipoActividad] as ComponentType<PropsActividad<Bloque["value"]>>;
  return <Componente actividadId={id} valor={bloque.value} resuelta={resuelta} alResolver={(correcto, pistas) => registrar(id, correcto, pistas)} />;
});

/** Barra de actividades, los bloques de la lección (actividades vía REGISTRO) y su cierre. */
export default function RenderBloques({ leccionKey, bloques, simples }: Props) {
  const { estado, listo, registrarActividad, completarLeccion } = useProgreso();
  const idDe = (b: Bloque) => `${leccionKey}#${b.value.id}`;
  const resuelta = (b: Bloque) => estado.actividades[idDe(b)]?.correcto === true;
  const actividades = bloques.filter((b) => esActividad(b.discriminant));
  const hechas = actividades.filter(resuelta).length;
  const todas = actividades.length > 0 && hechas === actividades.length;
  const completa = Boolean(estado.lecciones[leccionKey]);

  // Se completa sola al resolver la última actividad (o al recargar con todas resueltas), nunca antes de leer lo guardado.
  useEffect(() => {
    if (listo && todas && !completa) completarLeccion(leccionKey);
  }, [listo, todas, completa, leccionKey, completarLeccion]);

  const pct = actividades.length ? Math.round((hechas / actividades.length) * 100) : completa ? 100 : 0;
  const detalle = actividades.length ? `Actividades resueltas: ${hechas} de ${actividades.length}` : "Avance de la lección";

  return (
    <>
      <div className="mt-5 flex items-center gap-3">
        <BarraProgreso value={pct} etiqueta={detalle} />
        <span aria-hidden="true" className="w-10 shrink-0 text-right text-xs font-bold text-logro">
          {pct}%
        </span>
      </div>
      {actividades.length > 0 && (
        <p aria-hidden="true" className="mt-1 text-xs text-text-3">
          {detalle}
        </p>
      )}

      <div className="mt-8 flex flex-col gap-6">
        {bloques.map((b) => {
          if (!esActividad(b.discriminant)) return <Fragment key={b.value.id}>{simples[b.value.id]}</Fragment>;
          return <Actividad key={b.value.id} id={idDe(b)} bloque={b} resuelta={resuelta(b)} registrar={registrarActividad} />;
        })}
      </div>

      <div className="mt-10 flex min-h-10 flex-wrap items-center gap-3">
        {/* Región viva siempre presente para que el lector anuncie al completar. */}
        <div role="status">
          {completa && (
            <p className="flex items-center gap-2 text-sm font-semibold text-logro">
              <CheckCircle2 aria-hidden="true" className="size-5" />
              Completaste esta lección.
            </p>
          )}
        </div>
        {listo && !completa && actividades.length === 0 && (
          <Boton onClick={() => completarLeccion(leccionKey)}>
            <Check aria-hidden="true" className="size-4" />
            Terminé esta lección
          </Boton>
        )}
        {listo && !completa && actividades.length > 0 && (
          <p className="text-sm text-text-3">Resuelve las actividades para completar la lección.</p>
        )}
      </div>
    </>
  );
}
