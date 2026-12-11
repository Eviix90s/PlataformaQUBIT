"use client";

import { useRef, useState, type CSSProperties } from "react";

const DIA_MS = 86_400_000;
const SEMANAS = 53;
const FILAS = ["L", "", "M", "", "V", "", ""]; // lunes arriba; se rotulan lunes, miércoles y viernes
const MES = new Intl.DateTimeFormat("es-MX", { month: "short", timeZone: "UTC" });
const FECHA = new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/** 0 sin estudio; 1 a 4 según cuánto se hizo ese día (lecciones terminadas y aciertos). */
const nivel = (n: number) => (n <= 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : n <= 6 ? 3 : 4);

interface Props {
  /** Fecha local de hoy, 'YYYY-MM-DD'. */
  hoy: string;
  /** Cuánto se hizo cada día: 'YYYY-MM-DD' → cantidad. */
  porDia: Map<string, number>;
  protegidos: Set<string>;
  /** Sin movimiento no hay onda. */
  quieto: boolean;
}

/**
 * El último año como un campo de cuadros, uno por día (columnas = semanas, de lunes a domingo).
 * Al pasar el cursor por un día sale una onda desde él: cada cuadro se levanta un instante después que el anterior.
 */
export default function CampoRacha({ hoy, porDia, protegidos, quieto }: Props) {
  const [onda, setOnda] = useState<{ c: number; r: number; k: number } | null>(null);
  const ultima = useRef(0);
  const tHoy = Date.parse(`${hoy}T00:00:00Z`);
  // La última columna es la semana en curso; el campo empieza en lunes.
  const lunes = tHoy - ((new Date(tHoy).getUTCDay() + 6) % 7) * DIA_MS - (SEMANAS - 1) * 7 * DIA_MS;
  const dias = Array.from({ length: SEMANAS * 7 }, (_, i) => {
    const t = lunes + i * DIA_MS;
    const fecha = new Date(t).toISOString().slice(0, 10);
    return { t, fecha, c: Math.floor(i / 7), r: i % 7, n: porDia.get(fecha) ?? 0 };
  }).filter((d) => d.t <= tHoy);
  const meses = dias.filter((d) => new Date(d.t).getUTCDate() === 1).map((d) => ({ c: d.c, texto: MES.format(d.t).replace(".", "") }));
  const activos = dias.filter((d) => d.n > 0).length;
  const avances = dias.reduce((t, d) => t + d.n, 0);
  const resumen = [
    { rotulo: "Días activos", valor: activos },
    { rotulo: "Avances", valor: avances },
    { rotulo: "Por día activo", valor: activos ? Math.round((avances / activos) * 10) / 10 : 0 },
  ];

  // Una onda nueva, pero no más seguido de lo que tarda en recorrer el campo.
  const lanzar = (c: number, r: number, ahora: number) => {
    if (quieto) return;
    if (ahora - ultima.current < 220) return;
    ultima.current = ahora;
    setOnda((o) => ({ c, r, k: (o?.k ?? 0) + 1 }));
  };

  return (
    <div>
      <dl className="mb-3 flex flex-wrap gap-x-7 gap-y-2 text-sm">
        {resumen.map((r) => (
          <div key={r.rotulo}>
            <dt className="text-xs text-text-3">{r.rotulo}</dt>
            <dd className="font-display text-lg font-semibold">{r.valor}</dd>
          </div>
        ))}
      </dl>
      <div className="overflow-x-auto pb-1">
        <div className="campo-racha inline-grid gap-x-2 gap-y-1" style={{ gridTemplateColumns: "auto auto" }}>
          <span />
          <div aria-hidden="true" className="grid text-[10px] text-text-3" style={{ gridTemplateColumns: `repeat(${SEMANAS}, var(--celda))`, columnGap: "var(--hueco)" }}>
            {meses.map((m) => (
              <span key={m.c} style={{ gridColumn: m.c + 1 }}>
                {m.texto}
              </span>
            ))}
          </div>
          <div aria-hidden="true" className="grid text-[10px] leading-none text-text-3" style={{ gridTemplateRows: "repeat(7, var(--celda))", rowGap: "var(--hueco)" }}>
            {FILAS.map((d, i) => (
              <span key={i} className="flex items-center">
                {d}
              </span>
            ))}
          </div>
          <div
            role="img"
            aria-label={`Campo de estudio del último año: ${activos} ${activos === 1 ? "día activo" : "días activos"}`}
            data-onda={onda ? (onda.k % 2 ? "a" : "b") : undefined}
            className="campo-racha__campo grid"
            style={{ gridTemplateColumns: `repeat(${SEMANAS}, var(--celda))`, gridTemplateRows: "repeat(7, var(--celda))", gap: "var(--hueco)", ...(onda ? { "--oc": onda.c, "--or": onda.r } : {}) } as CSSProperties}
          >
            {dias.map((d) => (
              <span
                key={d.fecha}
                data-l={nivel(d.n)}
                data-protegido={protegidos.has(d.fecha) || undefined}
                data-hoy={d.fecha === hoy || undefined}
                title={`${FECHA.format(d.t)}: ${d.n > 0 ? `${d.n} ${d.n === 1 ? "avance" : "avances"}` : protegidos.has(d.fecha) ? "día protegido" : "sin estudio"}`}
                onPointerEnter={(e) => lanzar(d.c, d.r, e.timeStamp)}
                className="campo-racha__celda"
                style={{ gridColumn: d.c + 1, gridRow: d.r + 1, "--c": d.c, "--r": d.r } as CSSProperties}
              />
            ))}
          </div>
        </div>
      </div>
      <p aria-hidden="true" className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-text-3">
        <span className="campo-racha flex items-center gap-1">
          Menos
          {[0, 1, 2, 3, 4].map((l) => (
            <span key={l} data-l={l} className="campo-racha__celda" />
          ))}
          Más
        </span>
        <span className="campo-racha flex items-center gap-1">
          <span data-l={0} data-protegido className="campo-racha__celda" />
          Día protegido
        </span>
      </p>
    </div>
  );
}
