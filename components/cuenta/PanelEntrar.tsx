"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { iconoDe, TRAZO } from "@/components/marcas";
import Boton from "@/components/ui/Boton";
import * as ACCIONES from "@/lib/cuenta/acciones";
import type { Resultado } from "@/lib/cuenta/acciones";
import { useCuenta } from "@/lib/cuenta/contexto";
import { supabase, type Cliente } from "@/lib/supabase";
import { useCaptcha } from "./captcha";
import { ANCHO, Campo, ERROR_RED } from "./compartido";

type Acciones = Pick<typeof ACCIONES, "crearCuenta" | "pedirCodigo" | "reenviarCodigo" | "verificarCodigo" | "entrarCon" | "pedirRecuperacion">;
type Vista = "entrar" | "crear" | "codigo" | "recuperar" | "enviado";

const ENLACE =
  "rounded text-sm font-semibold text-text underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const ESPERA_REENVIO = 60;
const Google = iconoDe(TRAZO.google);
const GitHub = iconoDe(TRAZO.github);

const Invitado = ({ primario = false }: { primario?: boolean }) => (
  <Boton href="/tablero" variante={primario ? "primario" : "fantasma"} className={ANCHO}>
    Continuar como invitado
  </Boton>
);

export default function PanelEntrar({ acciones = ACCIONES, cliente = supabase }: { acciones?: Acciones; cliente?: Cliente | null }) {
  const { estado, correo: correoCuenta, disponible } = useCuenta();
  const router = useRouter();
  const { widget, obtener, esperando } = useCaptcha(disponible && estado === "invitado");
  const [vista, setVista] = useState<Vista>("entrar");
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [codigo, setCodigo] = useState("");
  const [acepto, setAcepto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");
  const [espera, setEspera] = useState(0);
  const [ronda, setRonda] = useState(0);
  const enCurso = useRef(false);
  const formulario = useRef<HTMLFormElement>(null);
  const contenido = useRef<HTMLDivElement>(null);
  const previa = useRef(vista);

  useEffect(() => {
    if (!ronda) return;
    const id = setInterval(() => setEspera((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [ronda]);

  // Al cambiar de vista, el foco va a su primer campo (en "enviado", al aviso). Al abrir la página no se mueve.
  useEffect(() => {
    if (previa.current === vista) return;
    previa.current = vista;
    contenido.current?.querySelector<HTMLElement>("input, [tabindex='-1']")?.focus();
  }, [vista]);

  const ir = (v: Vista) => {
    setVista(v);
    setError(null);
  };
  const fallar = (mensaje: string, campo = "input") => {
    setError(mensaje);
    formulario.current?.querySelector<HTMLElement>(campo)?.focus();
  };
  const arrancarEspera = () => {
    setEspera(ESPERA_REENVIO);
    setRonda((r) => r + 1);
  };

  async function correr(accion: (c: Cliente) => Promise<Resultado>, alExito: () => void) {
    if (!cliente || enCurso.current) return;
    enCurso.current = true;
    setOcupado(true);
    setError(null);
    try {
      const r = await accion(cliente);
      if (r.ok) alExito();
      else fallar(r.mensaje);
    } catch {
      fallar(ERROR_RED);
    } finally {
      enCurso.current = false;
      setOcupado(false);
    }
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    const sinDatos = !correo.trim() || (vista !== "recuperar" && !contrasena);
    if (vista === "codigo") {
      if (!/^\d{6}$/.test(codigo)) return fallar("Escribe el código de 6 dígitos.");
      return void correr((c) => acciones.verificarCodigo(c, correo, codigo), () => router.replace("/tablero"));
    }
    if (sinDatos) return fallar(vista === "recuperar" ? "Escribe tu correo." : "Escribe tu correo y tu contraseña.");
    if (vista === "entrar") {
      return void correr((c) => acciones.pedirCodigo(c, correo, contrasena, obtener), () => {
        setContrasena(""); // ya no hace falta: no se queda en memoria
        setCodigo("");
        arrancarEspera();
        ir("codigo");
      });
    }
    if (vista === "crear") {
      if (!acepto) return fallar("Acepta el aviso de privacidad para crear tu cuenta.", "[type=checkbox]");
      return void correr((c) => acciones.crearCuenta(c, correo, contrasena, obtener), () => {
        setContrasena("");
        setAviso("Revisa tu correo: te enviamos un enlace para confirmar tu cuenta. Si ya tenías cuenta, entra o recupera tu contraseña.");
        ir("enviado");
      });
    }
    void correr((c) => acciones.pedirRecuperacion(c, correo, obtener), () => {
      setAviso("Si ese correo tiene cuenta, te llegará un enlace para crear una contraseña nueva.");
      ir("enviado");
    });
  }

  const reenviar = () =>
    void correr((c) => acciones.reenviarCodigo(c, correo, obtener), arrancarEspera);
  const proveedor = (p: "google" | "github") => void correr((c) => acciones.entrarCon(c, p), () => {});

  if (!disponible || estado === "cargando") {
    return (
      <>
        <Invitado primario />
        <p className="mt-2 px-3 text-xs text-text-3">Tu avance se guarda en este navegador.</p>
      </>
    );
  }
  if (estado === "cuenta") {
    return (
      <>
        <p className="mb-4 text-sm text-text-2">Ya iniciaste sesión como {correoCuenta}.</p>
        <Boton href="/tablero" className={ANCHO}>Ir a Mi aprendizaje</Boton>
      </>
    );
  }

  const boton = (texto: string) => (
    <Boton type="submit" disabled={ocupado} className={ANCHO}>{ocupado ? "Un momento…" : texto}</Boton>
  );
  const enlace = (texto: string, a: Vista, extra = "") => (
    <button type="button" className={`${ENLACE} ${extra}`} onClick={() => ir(a)}>{texto}</button>
  );
  const social = (p: "google" | "github", Marca: typeof Google, texto: string) => (
    <Boton variante="secundario" disabled={ocupado} onClick={() => proveedor(p)} className={ANCHO}>
      <Marca className="size-4" />
      {texto}
    </Boton>
  );
  const cuerpo: Record<Vista, ReactNode> = {
    entrar: (
      <>
        <div className="mb-[22px] grid gap-2.5">
          {social("google", Google, "Continuar con Google")}
          {social("github", GitHub, "Continuar con GitHub")}
        </div>
        <div className="mb-[22px] flex items-center gap-3.5 whitespace-nowrap text-xs text-text-3 before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
          O con tu correo
        </div>
        <form ref={formulario} onSubmit={enviar} noValidate className="grid gap-4">
          <Campo id="correo" etiqueta="Correo" type="email" autoComplete="email" value={correo} onChange={(e) => setCorreo(e.target.value)} />
          <Campo id="contrasena" etiqueta="Contraseña" type="password" autoComplete="current-password" value={contrasena} onChange={(e) => setContrasena(e.target.value)} />
          {boton("Entrar")}
          <div className="flex justify-between">
            {enlace("¿Olvidaste tu contraseña?", "recuperar")}
            {enlace("Crear cuenta", "crear")}
          </div>
        </form>
        <div className="mt-5"><Invitado /></div>
      </>
    ),
    crear: (
      <form ref={formulario} onSubmit={enviar} noValidate className="grid gap-4">
        <Campo id="correo" etiqueta="Correo" type="email" autoComplete="email" value={correo} onChange={(e) => setCorreo(e.target.value)} />
        <Campo id="contrasena" etiqueta="Contraseña" type="password" autoComplete="new-password" ayuda="Mínimo 8 caracteres" value={contrasena} onChange={(e) => setContrasena(e.target.value)} />
        <label className="flex items-start gap-2 text-sm text-text-2">
          <input type="checkbox" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} aria-required="true" className="mt-0.5 size-4 accent-primario focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" />
          <span>
            Acepto el{" "}
            {/* Pestaña nueva: así no se pierde lo escrito en el formulario. */}
            <Link href="/privacidad" target="_blank" rel="noopener noreferrer" className={ENLACE}>
              aviso de privacidad <span className="sr-only">(abre en otra pestaña)</span>
            </Link>
          </span>
        </label>
        {boton("Crear cuenta")}
        {enlace("Ya tengo cuenta", "entrar")}
      </form>
    ),
    codigo: (
      <form ref={formulario} onSubmit={enviar} noValidate className="grid gap-4">
        <p role="status" className="text-sm text-text-2">Te enviamos un código de 6 dígitos a {correo}.</p>
        <Campo id="codigo" etiqueta="Código" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))} />
        {boton("Verificar")}
        <Boton variante="secundario" disabled={ocupado || espera > 0} onClick={reenviar} className={ANCHO}>
          Enviar otro código{espera > 0 && ` (${espera} s)`}
        </Boton>
        {enlace("Usar otro correo", "entrar")}
      </form>
    ),
    recuperar: (
      <form ref={formulario} onSubmit={enviar} noValidate className="grid gap-4">
        <Campo id="correo" etiqueta="Correo" type="email" autoComplete="email" value={correo} onChange={(e) => setCorreo(e.target.value)} />
        {boton("Enviar enlace")}
        {enlace("Volver a entrar", "entrar")}
      </form>
    ),
    enviado: (
      <div className="grid gap-4">
        <p role="status" tabIndex={-1} className="text-sm text-text-2 outline-none">{aviso}</p>
        {enlace("Volver a entrar", "entrar")}
      </div>
    ),
  };

  return (
    <>
      <div ref={contenido}>{cuerpo[vista]}</div>
      {error && <p role="alert" className="mt-3 text-sm text-red">{error}</p>}
      {esperando && <p role="status" className="mt-3 text-sm text-text-2">Completa la verificación de abajo.</p>}
      {widget}
    </>
  );
}
