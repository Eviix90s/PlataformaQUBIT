import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import icono from "@/app/icon.png";

export const metadata: Metadata = { title: "Aviso de privacidad — QUBIT" };

const CORREO = "soporte@qubitlabtec.com";
const enlace = "font-semibold text-text underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="mb-2 font-display text-xl font-semibold">{titulo}</h2>
      <div className="space-y-3 text-[15px] leading-relaxed text-text-2">{children}</div>
    </section>
  );
}

const Lista = ({ items }: { items: ReactNode[] }) => (
  <ul className="list-disc space-y-1 pl-5">
    {items.map((x, i) => <li key={i}>{x}</li>)}
  </ul>
);

// Página estática del aviso de privacidad (la liga el formulario de crear cuenta).
export default function Privacidad() {
  return (
    <main className="tema-claro flex flex-1 flex-col items-center bg-bg px-6 py-12 text-text">
      <div className="w-full max-w-[70ch]">
        <Link href="/" className="mb-8 flex w-fit items-center gap-[11px] rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
          <Image src={icono} alt="" width={38} height={38} className="size-[38px] rounded-[25%] ring-1 ring-border" />
          <span className="text-base font-bold tracking-[-0.2px]">QUBIT</span>
        </Link>
        <h1 className="font-display text-3xl font-semibold tracking-[-0.02em]">Aviso de privacidad</h1>
        <p className="mt-2 text-sm text-text-2">Última actualización: 11 de diciembre de 2026</p>

        <Seccion titulo="Quién es responsable">
          <p>
            El responsable de tus datos es el <strong>Equipo QUBIT</strong>, un proyecto de residencia profesional del TecNM campus Tlalnepantla. El sitio es{" "}
            <a href="https://qubitlabtec.com" className={enlace}>qubitlabtec.com</a>.
          </p>
        </Seccion>

        <Seccion titulo="Qué datos guardamos">
          <p>Solo si creas una cuenta:</p>
          <Lista items={[
            "Tu correo electrónico.",
            "Tu contraseña, que se guarda protegida de forma que nadie, ni el equipo, puede leerla.",
            "Tu nombre y los datos de perfil que tú escribas.",
          ]} />
          <p>Por ahora, tu avance en los cursos se queda en tu navegador. Más adelante se guardará en tu cuenta y actualizaremos este aviso cuando eso pase.</p>
          <p>Si entras como invitado, tu avance se queda solo en tu navegador y no lo recibimos.</p>
          <p>Si entras con Google o con GitHub, solo recibimos tu correo y tu perfil básico, lo que esos servicios nos envían.</p>
        </Seccion>

        <Seccion titulo="Para qué los usamos">
          <Lista items={[
            "Darte acceso a tu cuenta.",
            "Enviarte los correos de la cuenta: confirmación, códigos de entrada y avisos de seguridad.",
            "Más adelante, guardar tu avance en tu cuenta.",
          ]} />
          <p>No mostramos publicidad y no vendemos tus datos.</p>
        </Seccion>

        <Seccion titulo="Dónde se guardan">
          <p>Usamos estos servicios para que la plataforma funcione:</p>
          <Lista items={[
            "Supabase: la base de datos y el acceso a tu cuenta.",
            "Vercel: el sitio web.",
            "Resend: el envío de correos.",
            "Cloudflare: la comprobación contra bots al crear cuenta o entrar.",
          ]} />
        </Seccion>

        <Seccion titulo="Con quién se comparten">
          <p>No compartimos tus datos con nadie más. Solo los manejan los servicios de la sección anterior, para lo que cada uno hace.</p>
        </Seccion>

        <Seccion titulo="Tus derechos">
          <p>
            Puedes pedirnos que te mostremos, corrijamos o borremos tus datos. Escríbenos a {CORREO}.
          </p>
        </Seccion>

        <Seccion titulo="Cambios a este aviso">
          <p>Si cambiamos algo, actualizaremos esta página y la fecha de arriba.</p>
        </Seccion>

        <Seccion titulo="Contacto">
          <p>
            Dudas sobre tus datos o este aviso: <a href={`mailto:${CORREO}`} className={enlace}>{CORREO}</a>.
          </p>
        </Seccion>

        <Link href="/" className={`${enlace} mt-10 inline-block`}>Volver a Entrar</Link>
      </div>
    </main>
  );
}
