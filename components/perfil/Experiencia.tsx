"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { Check, Clock, Flame, Minus, Moon, Pencil, Plus, Snowflake, Goal, Trophy, X } from "lucide-react";
import { useQuieto } from "@/components/presentacion";
import BarraProgreso from "@/components/ui/BarraProgreso";
import Tarjeta from "@/components/ui/Tarjeta";
import { CONFIG_DEFECTO, guardarConfig, leerConfig, suscribirConfig } from "@/lib/config";
import { PROTECTORES_MES } from "@/lib/progreso/acciones";
import { useProgreso } from "@/lib/progreso/contexto";
import { duracion, useTiempo } from "@/lib/tiempo";
import CampoRacha from "./CampoRacha";

const DIA_MS = 86_400_000;
// Semana de lunes a domingo; sábado y domingo son opcionales.
const DIAS = [
  { inicial: "L", nombre: "lunes" },
  { inicial: "M", nombre: "martes" },
  { inicial: "M", nombre: "miércoles" },
  { inicial: "J", nombre: "jueves" },
  { inicial: "V", nombre: "viernes" },
  { inicial: "S", nombre: "sábado" },
  { inicial: "D", nombre: "domingo" },
];
// La barra de nivel arde desde 3 días de racha; cada protector gastado en el mes le quita fuerza, hasta volver a la normal.
const RACHA_FUEGO = 3;
// Anillo de la meta: radio, grosor y circunferencia.
const R = 40;
const GROSOR = 11;
const C = 2 * Math.PI * R;
const focoClaro = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current";

/**
 * Experiencia del perfil: racha con la semana en barras y los protectores, meta semanal con anillo y meta de tiempo por día (se cambian ahí mismo),
 * campo del último año, y nivel, XP, lecciones y aciertos. La píldora del encabezado lleva aquí (#experiencia).
 */
export default function Experiencia() {
  const { estado, xp, nivel, racha, mejorRacha, protectoresUsados, diasProtegidos, hoy } = useProgreso();
  const meta = useSyncExternalStore(suscribirConfig, () => leerConfig().metaSemanal, () => CONFIG_DEFECTO.metaSemanal);
  const metaMin = useSyncExternalStore(suscribirConfig, () => leerConfig().metaMinutos, () => CONFIG_DEFECTO.metaMinutos);
  const tiempo = useTiempo();
  const quieto = useQuieto();
  const mover = !quieto;
  const [editando, setEditando] = useState(false);
  const lapiz = useRef<HTMLButtonElement>(null);
  const quedan = PROTECTORES_MES - protectoresUsados;
  const fuego = racha >= RACHA_FUEGO ? quedan : 0;
  const protegidos = new Set(diasProtegidos);

  // Cuánto se hizo cada día: una lección terminada o un acierto cuentan 1; un día activo sin detalle cuenta 1.
  const porDia = new Map<string, number>(estado.diasActivos.map((f) => [f, 0]));
  const sumar = (fecha: string) => porDia.set(fecha, (porDia.get(fecha) ?? 0) + 1);
  Object.values(estado.lecciones).forEach(sumar);
  Object.values(estado.actividades).forEach((x) => x.correcto && sumar(x.fecha));
  for (const f of estado.diasActivos) if (!porDia.get(f)) porDia.set(f, 1);

  // Semana en curso, de lunes a domingo. Vacía hasta leer lo guardado (hoy === "").
  const semana = hoy
    ? DIAS.map((d, i) => {
        const tHoy = Date.parse(`${hoy}T00:00:00Z`);
        const lunes = tHoy - ((new Date(tHoy).getUTCDay() + 6) % 7) * DIA_MS;
        const fecha = new Date(lunes + i * DIA_MS).toISOString().slice(0, 10);
        const n = porDia.get(fecha) ?? 0;
        const estadoDia =
          n > 0 ? "estudiado" : protegidos.has(fecha) ? "protegido" : i >= 5 ? "descanso opcional" : fecha === hoy ? "pendiente" : fecha > hoy ? "por venir" : "sin estudio";
        return { ...d, fecha, n, min: tiempo[fecha] ?? 0, estadoDia, finDeSemana: i >= 5 };
      })
    : [];
  const tope = Math.max(4, ...semana.map((d) => d.n));
  const diasSemana = semana.filter((d) => d.n > 0).length;
  const pct = Math.min(1, diasSemana / meta);
  const faltan = Math.max(0, meta - diasSemana);
  const minHoy = tiempo[hoy] ?? 0;
  const minSemana = semana.reduce((t, d) => t + d.min, 0);

  const cerrarEdicion = () => {
    setEditando(false);
    requestAnimationFrame(() => lapiz.current?.focus());
  };
  const datos = [
    { rotulo: "Nivel", valor: nivel.nivel },
    { rotulo: "XP total", valor: xp },
    { rotulo: "Lecciones", valor: Object.keys(estado.lecciones).length },
    { rotulo: "Aciertos", valor: Object.values(estado.actividades).filter((a) => a.correcto).length },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        {/* Racha: verde, el color del progreso. */}
        <div className="flex flex-col rounded-xl bg-logro p-5 text-on-logro">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold opacity-85">{racha > 0 ? "En racha" : "Tu racha"}</span>
            <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-on-logro/15 px-2.5 text-xs font-semibold">
              <Trophy aria-hidden="true" className="size-3.5" />
              Mejor racha: {mejorRacha} {mejorRacha === 1 ? "día" : "días"}
            </span>
          </div>
          <div className="mt-3 flex items-end gap-3">
            <p className="font-display text-7xl font-semibold leading-[0.9] tracking-tight">
              {racha} <span className="font-sans text-base font-semibold tracking-normal">{racha === 1 ? "día de racha" : "días de racha"}</span>
            </p>
            <Flame aria-hidden="true" className={`mb-1 size-7 ${racha > 0 ? "" : "opacity-40"} ${racha > 0 && mover ? "flama" : ""}`} fill={racha > 0 ? "currentColor" : "none"} />
          </div>

          <div className="mt-auto pt-5">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Clock aria-hidden="true" className="size-4 shrink-0" />
              Hoy llevas {duracion(minHoy)} en la plataforma
            </p>
            <p className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs font-semibold opacity-85">
              <span>Esta semana · {duracion(minSemana)}</span>
              <span>{racha > 0 ? "Estudia hoy para que siga creciendo" : "Una lección o un acierto la enciende"}</span>
            </p>
            <ol aria-label="Esta semana" className="mt-2 grid grid-cols-7 gap-1.5 sm:gap-2">
              {semana.map((d, i) => (
                <li key={d.fecha} className="flex flex-col items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className={`relative block h-16 w-full overflow-hidden rounded-lg ${d.finDeSemana ? "bg-on-logro/5" : "bg-on-logro/15"} ${d.fecha === hoy ? "shadow-[inset_0_0_0_1.5px_var(--on-logro)]" : ""}`}
                  >
                    {d.n > 0 && (
                      <span className={`absolute inset-x-0 bottom-0 block origin-bottom rounded-lg bg-on-logro ${mover ? "barra-sube" : ""}`} style={{ height: `${Math.max(12, (d.n / tope) * 100)}%`, animationDelay: `${i * 0.05}s` }} />
                    )}
                    {d.estadoDia === "protegido" && <Snowflake className="absolute inset-0 m-auto size-4" />}
                    {d.estadoDia === "descanso opcional" && <Moon className="absolute inset-0 m-auto size-3.5 opacity-60" />}
                  </span>
                  <span aria-hidden="true" className={`text-xs font-bold ${d.fecha === hoy ? "" : "opacity-75"}`}>
                    {d.fecha === hoy ? "Hoy" : d.inicial}
                  </span>
                  <span className="sr-only">
                    {d.nombre}: {d.estadoDia}
                    {d.n > 0 && `, ${d.n} ${d.n === 1 ? "avance" : "avances"}`}
                    {d.min > 0 && `, ${duracion(d.min)} en la plataforma`}
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-4 flex flex-wrap items-center gap-2 border-t border-on-logro/15 pt-3 text-sm font-semibold">
              <span aria-hidden="true" className="flex gap-1">
                {Array.from({ length: PROTECTORES_MES }, (_, i) => (
                  <Snowflake key={i} className={`size-5 ${i < quedan ? "" : "opacity-35"}`} />
                ))}
              </span>
              {quedan} de {PROTECTORES_MES} protectores este mes
            </p>
          </div>
        </div>

        {/* Meta semanal: panel oscuro en tema claro y claro en tema oscuro (color de acento). */}
        <div className="flex flex-col rounded-xl bg-accent p-5 text-on-accent md:min-h-60" onKeyDown={(e) => e.key === "Escape" && editando && cerrarEdicion()}>
          <div className="flex items-center justify-between">
            <h3 id="titulo-meta" className="text-sm font-semibold opacity-75">
              Meta semanal
            </h3>
            <button
              ref={lapiz}
              type="button"
              aria-label={editando ? "Cerrar el editor de la meta" : "Cambiar la meta semanal"}
              aria-expanded={editando}
              onClick={() => (editando ? cerrarEdicion() : setEditando(true))}
              className={`grid size-9 place-items-center rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--on-accent)_25%,transparent)] hover:bg-on-accent/10 ${focoClaro}`}
            >
              {editando ? <X aria-hidden="true" className="size-4" /> : <Pencil aria-hidden="true" className="size-4" />}
            </button>
          </div>
          {editando ? (
            <div className="mt-auto">
              <p className="text-sm font-semibold opacity-75">Días de estudio por semana</p>
              <div className="mt-3 flex items-center gap-4">
                <button type="button" aria-label="Un día menos" disabled={meta <= 1} onClick={() => guardarConfig({ metaSemanal: meta - 1 })} className={`grid size-12 place-items-center rounded-full bg-on-accent/10 disabled:opacity-40 ${focoClaro}`}>
                  <Minus aria-hidden="true" className="size-4" />
                </button>
                <output aria-live="polite" aria-label={`${meta} ${meta === 1 ? "día" : "días"}`} className="min-w-[2ch] text-center font-display text-5xl font-semibold leading-none">
                  {meta}
                </output>
                <button type="button" aria-label="Un día más" disabled={meta >= 7} onClick={() => guardarConfig({ metaSemanal: meta + 1 })} className={`grid size-12 place-items-center rounded-full bg-on-accent/10 disabled:opacity-40 ${focoClaro}`}>
                  <Plus aria-hidden="true" className="size-4" />
                </button>
              </div>
              <p className="mt-5 text-sm font-semibold opacity-75">Tiempo por día</p>
              <div className="mt-3 flex items-center gap-4">
                <button type="button" aria-label="15 minutos menos" disabled={metaMin <= 15} onClick={() => guardarConfig({ metaMinutos: metaMin - 15 })} className={`grid size-12 place-items-center rounded-full bg-on-accent/10 disabled:opacity-40 ${focoClaro}`}>
                  <Minus aria-hidden="true" className="size-4" />
                </button>
                <output aria-live="polite" className="min-w-[7ch] text-center font-display text-3xl font-semibold leading-none">
                  {duracion(metaMin)}
                </output>
                <button type="button" aria-label="15 minutos más" disabled={metaMin >= 240} onClick={() => guardarConfig({ metaMinutos: metaMin + 15 })} className={`grid size-12 place-items-center rounded-full bg-on-accent/10 disabled:opacity-40 ${focoClaro}`}>
                  <Plus aria-hidden="true" className="size-4" />
                </button>
              </div>
              <button type="button" onClick={cerrarEdicion} className={`mt-5 inline-flex h-10 items-center gap-1.5 rounded-full bg-on-accent px-4 text-sm font-semibold text-accent ${focoClaro}`}>
                <Check aria-hidden="true" className="size-4" /> Listo
              </button>
            </div>
          ) : (
            <div className="mt-auto flex flex-col">
              <div className="flex items-center gap-4">
                <div className="min-w-0 flex-1">
                  <p className="font-display text-6xl font-semibold leading-none tracking-tight">
                    {Math.round(pct * 100)}
                    <span className="text-lg font-semibold opacity-75">%</span>
                  </p>
                  <p className="mt-2 text-sm font-semibold opacity-75">
                    {diasSemana} de {meta} {meta === 1 ? "día" : "días"} esta semana
                  </p>
                </div>
                <div className="relative w-28 flex-none" role="meter" aria-labelledby="titulo-meta" aria-valuenow={Math.round(pct * 100)} aria-valuemin={0} aria-valuemax={100}>
                  <svg viewBox="0 0 100 100" aria-hidden="true" className="block h-auto w-full -rotate-90">
                    <circle cx="50" cy="50" r={R} fill="none" strokeWidth={GROSOR} className="stroke-current opacity-15" />
                    <circle
                      cx="50"
                      cy="50"
                      r={R}
                      fill="none"
                      strokeWidth={GROSOR}
                      strokeLinecap="round"
                      strokeDasharray={C}
                      strokeDashoffset={C * (1 - pct)}
                      className={`stroke-logro ${mover ? "transition-[stroke-dashoffset] duration-1000 ease-out" : ""}`}
                    />
                  </svg>
                  <span aria-hidden="true" className="absolute inset-0 grid place-items-center text-logro">
                    {pct >= 1 ? <Check className="size-7" /> : <Goal className="size-7" />}
                  </span>
                </div>
              </div>
              <dl className="mt-5 grid grid-cols-2 gap-2 border-t border-on-accent/15 pt-4 text-sm font-semibold">
                <div>
                  <dt className="opacity-75">Por cumplir</dt>
                  <dd className="flex items-center gap-2 text-base">
                    <span aria-hidden="true" className="size-2 rounded-full bg-logro" />
                    {faltan === 0 ? "Meta cumplida" : `${faltan} ${faltan === 1 ? "día" : "días"}`}
                  </dd>
                </div>
                <div>
                  <dt className="opacity-75">Tiempo de hoy</dt>
                  <dd className="text-base">
                    {duracion(minHoy)} de {duracion(metaMin)}
                    <span
                      role="progressbar"
                      aria-label="Meta de tiempo de hoy"
                      aria-valuenow={Math.min(100, Math.round((minHoy / metaMin) * 100))}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-on-accent/15"
                    >
                      <span className="block h-full rounded-full bg-logro" style={{ width: `${Math.min(100, (minHoy / metaMin) * 100)}%` }} />
                    </span>
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      </div>

      <Tarjeta>
        <h3 className="font-semibold">Tu último año</h3>
        <p className="mb-4 mt-1 text-xs text-text-3">
          Cuentan los días de lunes a viernes: si faltas uno, se usa un protector solo y tu racha sigue. Sábado y domingo son opcionales: estudiar suma, y descansar no te quita nada.
        </p>
        {hoy && <CampoRacha hoy={hoy} porDia={porDia} protegidos={protegidos} quieto={quieto} />}
      </Tarjeta>

      <Tarjeta>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {datos.map((d) => (
            <div key={d.rotulo} className="rounded-md border border-border-soft p-3">
              <dt className="text-xs text-text-3">{d.rotulo}</dt>
              <dd className="font-display text-2xl font-semibold">{d.valor}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 flex items-baseline justify-between gap-2 text-sm">
          <span className="font-semibold">{nivel.siguiente === null ? "Nivel máximo" : `Hacia el nivel ${nivel.nivel + 1}`}</span>
          <span className="text-text-3">{nivel.siguiente === null ? `${xp} XP` : `${xp} / ${nivel.siguiente} XP`}</span>
        </div>
        <div className="relative mt-2">
          <BarraProgreso
            value={nivel.pct}
            etiqueta={nivel.siguiente === null ? "Nivel máximo alcanzado" : `Avance hacia el nivel ${nivel.nivel + 1}`}
            fuego={mover ? fuego : 0}
          />
          {/* Llamas en la punta del avance: una por cada nivel de fuerza, la más alta al frente. */}
          {fuego > 0 && (
            <span aria-hidden="true" className="pointer-events-none absolute bottom-0.5 flex -translate-x-1/2 items-end text-warn" style={{ left: `clamp(0.75rem, ${nivel.pct}%, calc(100% - 0.75rem))` }}>
              {Array.from({ length: fuego }, (_, i) => (
                <Flame key={i} fill="currentColor" className={`-mx-1 ${mover ? "flama" : ""}`} style={{ width: 12 + i * 5, height: 12 + i * 5, animationDelay: `${i * -0.2}s` }} />
              ))}
            </span>
          )}
        </div>
        <p className="mt-2 text-xs text-text-3">
          {fuego > 0 && <span className="font-semibold text-warn">¡Tu barra está en llamas por tu racha! </span>}
          {nivel.siguiente === null ? "Llegaste al nivel más alto." : `Te faltan ${nivel.siguiente - xp} XP. Cada lección da 50 XP y cada acierto hasta 10.`}
          {racha >= RACHA_FUEGO && fuego < PROTECTORES_MES && fuego > 0 && " Cada falta entre semana le baja fuerza a la llama."}
          {racha < RACHA_FUEGO && ` Con ${RACHA_FUEGO} días de racha la barra se enciende.`}
        </p>
      </Tarjeta>
    </div>
  );
}
