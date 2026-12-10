import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import icono from "@/app/icon.png";
import Escena3D from "@/components/escena-3d";
import HerramientasFlotantes from "@/components/herramientas-flotantes";
import { Letras, Presentacion, Rotador, Splash } from "@/components/presentacion";
import Robot2D from "@/components/robot-2d";
import Boton from "@/components/ui/Boton";
import PausaAnimaciones from "@/components/ui/PausaAnimaciones";

export const metadata: Metadata = { title: "Entrar — QUBIT" };

const ROBOT = "https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode";
// Nombres cortos de los 4 cursos, como en la demo (los títulos completos no caben en una línea).
const CURSOS = ["IA Generativa", "Ciberseguridad", "Automatización", "Linux"];
const LINEAS = ["Desarrolla tus", "habilidades con"];

const velo = (pct: number) => `color-mix(in srgb, var(--bg) ${pct}%, transparent)`;

export default function Entrar() {
  return (
    <Presentacion className="flex flex-1 flex-col md:flex-row">
      <Splash className="tema-oscuro fixed inset-0 z-50 bg-bg" />

      <section
        aria-label="Presentación de QUBIT"
        className="tema-oscuro relative flex min-h-[190px] flex-col justify-end overflow-hidden bg-bg px-6 pb-[84px] pt-6 text-text max-md:min-h-[320px] md:flex-[1.7] md:justify-center md:px-10 md:py-16 lg:px-[72px]"
      >
        <Escena3D
          escena={ROBOT}
          respaldo={<Robot2D />}
          alt="Ilustración de un robot amigable"
          movil
          flotar
          className="absolute bottom-7 right-0 top-16 z-[1] w-[max(160px,calc(100%_-_190px))] max-md:pointer-events-none md:inset-y-0 md:left-[18%] md:right-8 md:size-auto"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2] md:hidden"
          style={{
            background: `linear-gradient(to right, var(--bg) 24%, ${velo(30)} 52%, transparent 72%), linear-gradient(to top, ${velo(85)} 0%, transparent 26%)`,
          }}
        />
        {/* Luz suave hacia el panel claro: la unión se difumina en vez de cortarse */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-28 bg-linear-to-t from-text/[0.06] to-transparent md:inset-x-auto md:inset-y-0 md:right-0 md:h-auto md:w-56 md:bg-linear-to-l"
        />
        <HerramientasFlotantes />

        <Link
          href="/"
          className="absolute left-6 top-[17px] z-[3] flex w-fit items-center gap-[11px] rounded-lg max-md:max-w-[calc(100%-5.5rem)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:left-10 md:top-10 lg:left-[72px]"
        >
          <Image src={icono} alt="" width={38} height={38} className="size-[38px] rounded-[25%] ring-1 ring-border" />
          <span className="min-w-0">
            <span className="block text-base font-bold leading-tight tracking-[-0.2px]">QUBIT</span>
            <span className="block text-[10px] uppercase tracking-[0.8px] text-text-2">TecNM · Plataforma Educativa</span>
          </span>
        </Link>

        <div className="relative z-[3] max-w-[600px] md:-mt-[5vh]">
          <h2
            aria-label={`${LINEAS.join(" ")} ${CURSOS.slice(0, -1).join(", ")} y ${CURSOS.at(-1)}`}
            className="titulo-degradado font-display text-[22px] font-semibold leading-[1.06] tracking-[-0.03em] md:mb-[18px] md:text-[clamp(34px,4.3vw,64px)]"
          >
            {LINEAS.map((linea, i) => (
              <span key={linea} aria-hidden="true">
                <span className="inline-block whitespace-nowrap">
                  <Letras texto={linea} inicio={120 + i * LINEAS[0].length * 22} paso={22} />
                </span>
                <br />
              </span>
            ))}
            <em aria-hidden="true" className="rotador">
              <Rotador frases={CURSOS} espera={800} />
            </em>
          </h2>
          <p className="mb-[30px] hidden max-w-[420px] text-[15px] text-text/85 md:block">
            Cursos prácticos de IA Generativa, Ciberseguridad, Linux y Automatización para docentes y estudiantes del TecNM.
          </p>
        </div>

        {/* Pausa discreta junto al pie (WCAG 2.2.2): congela el robot, los íconos y la palabra que cambia. */}
        <div className="absolute bottom-10 left-4 z-[3] flex items-center gap-2 md:bottom-[28px] md:left-10 lg:left-[72px]">
          <PausaAnimaciones className="size-7! border-transparent! bg-transparent! text-text-3!" />
          <p className="hidden text-[11.5px] text-text-3 md:block">TecNM campus Tlalnepantla · Proyecto de titulación ITIC 2026</p>
        </div>
      </section>

      {/* Panel claro como hoja encima del oscuro: esquinas redondeadas y sombra suave en la unión */}
      <main className="tema-claro relative z-[4] -mt-7 flex flex-1 flex-col items-center justify-center rounded-t-[28px] bg-bg px-6 pb-14 pt-9 text-text shadow-[0_-24px_60px_-28px_rgb(0_0_0/0.6)] md:-ml-8 md:mt-0 md:rounded-l-[32px] md:rounded-t-none md:px-10 md:py-12 md:shadow-[-28px_0_70px_-30px_rgb(0_0_0/0.7)]">
        <div className="w-full max-w-[400px]">
          <h1 className="mb-1.5 font-display text-[26px] font-semibold tracking-[-0.02em]">¡Te damos la bienvenida!</h1>
          <p className="mb-[30px] text-sm text-text-2">Elige cómo quieres entrar a QUBIT.</p>

          <Boton href="/tablero" className="h-12 w-full rounded-full! font-bold!">
            Continuar como invitado
          </Boton>
          <p className="mt-2 px-3 text-xs text-text-3">Tu avance se guarda en este navegador.</p>

          <div className="my-[26px] flex items-center gap-3.5 whitespace-nowrap text-xs text-text-3 before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
            O continúa con
          </div>

          <Boton variante="secundario" disabled className="h-12 w-full cursor-not-allowed rounded-full!">
            Continuar con Google
            <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-semibold text-text-2">Próximamente</span>
          </Boton>
        </div>
      </main>
    </Presentacion>
  );
}
