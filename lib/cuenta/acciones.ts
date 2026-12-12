import type { Cliente } from "@/lib/supabase";
import { mensajeError } from "./errores";
import { payloadDeToken } from "./sesion";

export type Resultado = { ok: true } | { ok: false; mensaje: string };
// Cada llamada da un token nuevo (son de un solo uso), o undefined si no hay captcha.
export type Captcha = () => Promise<string | undefined>;

const normalizar = (correo: string) => correo.trim().toLowerCase();
const resultado = (error: { code?: string; message?: string } | null): Resultado =>
  error ? { ok: false, mensaje: mensajeError(error) } : { ok: true };
const contrasenaCorta = (c: string) => c.length < 8;
const CORTA: Resultado = { ok: false, mensaje: mensajeError({ code: "weak_password" }) };

export async function crearCuenta(c: Cliente, correo: string, contrasena: string, captcha: Captcha): Promise<Resultado> {
  if (contrasenaCorta(contrasena)) return CORTA;
  const { error } = await c.auth.signUp({
    email: normalizar(correo),
    password: contrasena,
    options: { emailRedirectTo: `${location.origin}/auth/callback`, captchaToken: await captcha() },
  });
  // El límite de envío llega cuando el primer correo ya salió: para la persona es éxito.
  return resultado(error?.code === "over_email_send_rate_limit" ? null : error);
}

// La contraseña sola nunca deja sesión: se cierra y el código del correo es el segundo paso obligatorio.
export async function pedirCodigo(c: Cliente, correo: string, contrasena: string, captcha: Captcha): Promise<Resultado> {
  const email = normalizar(correo);
  const { error } = await c.auth.signInWithPassword({ email, password: contrasena, options: { captchaToken: await captcha() } });
  if (error) return resultado(error);
  await c.auth.signOut({ scope: "local" });
  return reenviarCodigo(c, email, captcha);
}

export async function reenviarCodigo(c: Cliente, correo: string, captcha: Captcha): Promise<Resultado> {
  const { error } = await c.auth.signInWithOtp({
    email: normalizar(correo),
    options: { shouldCreateUser: false, captchaToken: await captcha() },
  });
  return resultado(error);
}

export async function verificarCodigo(c: Cliente, correo: string, codigo: string): Promise<Resultado> {
  const { error } = await c.auth.verifyOtp({ email: normalizar(correo), token: codigo, type: "email" });
  return resultado(error);
}

export async function entrarCon(c: Cliente, proveedor: "google" | "github"): Promise<Resultado> {
  const { error } = await c.auth.signInWithOAuth({ provider: proveedor, options: { redirectTo: `${location.origin}/auth/callback` } });
  return resultado(error);
}

// Responde ok exista o no el correo. Solo falla sin red, por límite de peticiones o por captcha:
// over_email_send_rate_limit solo sale si el correo existe, así que también da ok.
export async function pedirRecuperacion(c: Cliente, correo: string, captcha: Captcha): Promise<Resultado> {
  const { error } = await c.auth.resetPasswordForEmail(normalizar(correo), {
    redirectTo: `${location.origin}/auth/nueva-contrasena`,
    captchaToken: await captcha(),
  });
  return error && (!error.code || /^(over_request|captcha)/.test(error.code)) ? resultado(error) : { ok: true };
}

export async function cambiarContrasena(c: Cliente, nueva: string): Promise<Resultado> {
  if (contrasenaCorta(nueva)) return CORTA;
  const { error } = await c.auth.updateUser({ password: nueva });
  return resultado(error);
}

export async function salir(c: Cliente): Promise<void> {
  await c.auth.signOut({ scope: "local" });
}

/** Abre la sesión que llega en la URL (enlace de correo, Google o GitHub) y quita los tokens de la barra de direcciones. */
export async function sesionDeUrl(c: Cliente): Promise<void> {
  const p = new URLSearchParams(location.hash.slice(1));
  const access_token = p.get("access_token");
  if (!access_token) return;
  // replaceState reescribe esta entrada del historial de la pestaña: "Atrás" ya no devuelve la dirección con tokens.
  // Va antes de esperar a Supabase, por si la respuesta tarda o falla. El historial general del navegador sí guarda la dirección original.
  // shortcut: Next aún recuerda la URL inicial; no usar router.refresh() ni server actions en /auth/* antes de salir con router.replace.
  history.replaceState(history.state, "", location.pathname + location.search);
  const refresh_token = p.get("refresh_token");
  // Una dirección vieja (token vencido) no abre sesión: setSession la renovaría con su refresh_token, que no caduca.
  const vigente = Number(payloadDeToken(access_token)?.exp) * 1000 > Date.now();
  if (!refresh_token || !vigente) return;
  await c.auth.setSession({ access_token, refresh_token });
}
