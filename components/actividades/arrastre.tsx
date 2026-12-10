"use client";

// Arrastre con dnd-kit: una mejora sobre los botones de Ordenar y Relacionar, que ya funcionan sin él.
// Este archivo llega aparte, cuando la actividad se acerca a la pantalla (useArrastre en comun.tsx), no al cargar la lección.
// Por eso no envuelve a la lista: se monta a su lado y le entrega a cada elemento su `Agarre`, sin volver a montar nada
// (el foco y un clic a medias se conservan).
import { useLayoutEffect, useMemo, type ButtonHTMLAttributes, type CSSProperties } from "react";
import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

/** Lo que dnd-kit le pone a un elemento: `ref` y `estilo` al <li>, `asa` al botón que se toma. */
export type Agarre = {
  ref(el: HTMLElement | null): void;
  asa?: ButtonHTMLAttributes<HTMLButtonElement> & { ref?(el: HTMLElement | null): void };
  estilo: CSSProperties;
  arrastrando: boolean;
  encima?: boolean;
};

// Opciones fijas: si cambiaran en cada pintado, dnd-kit daría listeners nuevos y cada Agarre se entregaría sin fin.
const TACTIL = { activationConstraint: { delay: 150, tolerance: 6 } };
const TECLADO = { coordinateGetter: sortableKeyboardCoordinates };
const MOUSE_CON_UMBRAL = { activationConstraint: { distance: 6 } };

type Entrega = (id: string, agarre: Agarre) => void;

type PropsOrdenar = { id: string; pasos: string[]; orden: number[]; alMover(desde: number, hacia: number): void; alAgarre: Entrega };

/** Lista ordenable con mouse, dedo o teclado (Espacio, flechas, Espacio). */
export function ArrastreOrdenar({ id, pasos, orden, alMover, alAgarre }: PropsOrdenar) {
  const sensores = useSensors(
    useSensor(MouseSensor),
    useSensor(TouchSensor, TACTIL),
    useSensor(KeyboardSensor, TECLADO),
  );
  const texto = (p: UniqueIdentifier) => pasos[Number(p)];
  const lugar = (p: UniqueIdentifier) => `la posición ${orden.indexOf(Number(p)) + 1} de ${pasos.length}`;
  const anuncios: Announcements = {
    onDragStart: ({ active }) => `Tomaste el paso «${texto(active.id)}». Está en ${lugar(active.id)}.`,
    onDragOver: ({ active, over }) => (over ? `«${texto(active.id)}» pasa a ${lugar(over.id)}.` : `«${texto(active.id)}» está fuera de la lista.`),
    onDragEnd: ({ active, over }) =>
      over ? `Soltaste el paso «${texto(active.id)}» en ${lugar(over.id)}.` : `Soltaste el paso «${texto(active.id)}» sin moverlo.`,
    onDragCancel: ({ active }) => `Cancelaste. «${texto(active.id)}» regresó a su lugar.`,
  };
  return (
    <DndContext
      id={id}
      sensors={sensores}
      collisionDetection={closestCenter}
      accessibility={{
        announcements: anuncios,
        screenReaderInstructions: {
          draggable:
            "Para mover un paso, presiona Espacio o Enter. Cámbialo de lugar con las flechas arriba y abajo, y presiona Espacio o Enter otra vez para soltarlo. Escape cancela.",
        },
      }}
      onDragEnd={({ active, over }) => {
        if (over && active.id !== over.id) alMover(orden.indexOf(Number(active.id)), orden.indexOf(Number(over.id)));
      }}
    >
      <SortableContext items={orden.map(String)} strategy={verticalListSortingStrategy}>
        {orden.map((p) => (
          <AgarrePaso key={p} id={String(p)} alAgarre={alAgarre} />
        ))}
      </SortableContext>
    </DndContext>
  );
}

function AgarrePaso({ id, alAgarre }: { id: string; alAgarre: Entrega }) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id,
    attributes: { roleDescription: "paso que se puede mover" },
  });
  const traslado = CSS.Translate.toString(transform); // texto: dnd-kit da un objeto nuevo en cada pintado mientras se arrastra
  const agarre = useMemo<Agarre>(
    () => ({
      ref: setNodeRef,
      asa: { ref: setActivatorNodeRef, ...attributes, ...listeners } as Agarre["asa"],
      estilo: { transform: traslado, transition },
      arrastrando: isDragging,
    }),
    [setNodeRef, setActivatorNodeRef, attributes, listeners, traslado, transition, isDragging],
  );
  useLayoutEffect(() => alAgarre(id, agarre), [id, agarre, alAgarre]); // antes de pintar: el paso sigue al puntero sin retraso
  return null;
}

type Par = { izquierda: string; derecha: string };
type PropsRelacionar = { id: string; pares: Par[]; alUnir(izquierda: number, derecha: number): void; alAgarre: Entrega };
const num = (id: UniqueIdentifier) => Number(String(id).slice(4)); // "izq-3" / "der-3" → 3

/** Unir pares arrastrando con mouse o dedo (el teclado usa los botones). */
export function ArrastreRelacionar({ id, pares, alUnir, alAgarre }: PropsRelacionar) {
  const sensores = useSensors(useSensor(MouseSensor, MOUSE_CON_UMBRAL), useSensor(TouchSensor, TACTIL));
  const anuncios: Announcements = {
    onDragStart: ({ active }) => `Tomaste «${pares[num(active.id)].izquierda}».`,
    onDragOver: ({ active, over }) =>
      over ? `«${pares[num(active.id)].izquierda}» está sobre «${pares[num(over.id)].derecha}».` : "No está sobre ninguna opción.",
    onDragEnd: ({ active, over }) =>
      over ? `Uniste «${pares[num(active.id)].izquierda}» con «${pares[num(over.id)].derecha}».` : "Lo soltaste sin unirlo.",
    onDragCancel: () => "Cancelaste el arrastre.",
  };
  return (
    <DndContext
      id={id}
      sensors={sensores}
      accessibility={{
        announcements: anuncios,
        screenReaderInstructions: { draggable: "Elige un término y después su pareja. También puedes arrastrarlo con el mouse o el dedo." },
      }}
      onDragEnd={({ active, over }) => over && alUnir(num(active.id), num(over.id))}
    >
      {pares.flatMap((_, i) =>
        (["izq", "der"] as const).map((lado) => <AgarreElemento key={`${lado}-${i}`} id={`${lado}-${i}`} lado={lado} alAgarre={alAgarre} />),
      )}
    </DndContext>
  );
}

/** La izquierda se arrastra y la derecha recibe. */
function AgarreElemento({ id, lado, alAgarre }: { id: string; lado: "izq" | "der"; alAgarre: Entrega }) {
  const { setNodeRef: refOrigen, listeners, transform, isDragging } = useDraggable({ id, disabled: lado === "der" });
  const { setNodeRef: refDestino, isOver } = useDroppable({ id, disabled: lado === "izq" });
  const traslado = CSS.Translate.toString(transform);
  const agarre = useMemo<Agarre>(
    () => ({
      ref: lado === "izq" ? refOrigen : refDestino,
      asa: lado === "izq" ? (listeners as Agarre["asa"]) : undefined,
      estilo: { transform: traslado },
      arrastrando: isDragging,
      encima: isOver,
    }),
    [lado, refOrigen, refDestino, listeners, traslado, isDragging, isOver],
  );
  useLayoutEffect(() => alAgarre(id, agarre), [id, agarre, alAgarre]);
  return null;
}
