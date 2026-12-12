import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Cliente } from "@/lib/supabase";
import type { Captcha } from "@/lib/cuenta/acciones";
import { token } from "./token";
import {
  cambiarContrasena, crearCuenta, entrarCon, pedirCodigo, pedirRecuperacion, reenviarCodigo, salir, sesionDeUrl, verificarCodigo,
} from "@/lib/cuenta/acciones";

const ok = () => vi.fn().mockResolvedValue({ data: {}, error: null });
const nuevo = () => ({
  auth: {
    signUp: ok(), signInWithPassword: ok(), signInWithOtp: ok(), signOut: ok(), verifyOtp: ok(),
    signInWithOAuth: ok(), resetPasswordForEmail: ok(), updateUser: ok(), setSession: ok(),
  },
});
let c: ReturnType<typeof nuevo>;
let captcha: Captcha;
const cl = () => c as unknown as Cliente; // un solo cast para el cliente falso

afterEach(() => history.replaceState(null, "", "/"));
beforeEach(() => {
  c = nuevo();
  captcha = vi.fn<Captcha>().mockResolvedValueOnce("t1").mockResolvedValueOnce("t2");
});

it("pedirCodigo: valida la contraseña, cierra esa sesión y envía el código", async () => {
  const r = await pedirCodigo(cl(), "a@b.mx", "secreto12", captcha);
  expect(r).toEqual({ ok: true });
  expect(c.auth.signInWithPassword).toHaveBeenCalledWith({ email: "a@b.mx", password: "secreto12", options: { captchaToken: "t1" } });
  expect(c.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  expect(c.auth.signInWithOtp).toHaveBeenCalledWith({ email: "a@b.mx", options: { shouldCreateUser: false, captchaToken: "t2" } });
  expect(c.auth.signOut.mock.invocationCallOrder[0]).toBeLessThan(c.auth.signInWithOtp.mock.invocationCallOrder[0]);
});
it("pedirCodigo: con contraseña incorrecta no envía código", async () => {
  c.auth.signInWithPassword.mockResolvedValue({ data: {}, error: { code: "invalid_credentials" } });
  expect(await pedirCodigo(cl(), "a@b.mx", "mala", captcha)).toEqual({ ok: false, mensaje: "Correo o contraseña incorrectos." });
  expect(c.auth.signInWithOtp).not.toHaveBeenCalled();
});
it("pedirCodigo: con correo sin confirmar avisa y no envía código", async () => {
  c.auth.signInWithPassword.mockResolvedValue({ data: {}, error: { code: "email_not_confirmed" } });
  const r = await pedirCodigo(cl(), "a@b.mx", "secreto12", captcha);
  expect(r).toMatchObject({ ok: false, mensaje: expect.stringContaining("confirmar tu correo") });
  expect(c.auth.signInWithOtp).not.toHaveBeenCalled();
});
it("pedirCodigo: si falla el envío del código, la sesión de contraseña ya quedó cerrada", async () => {
  c.auth.signInWithOtp.mockResolvedValue({ data: {}, error: { code: "over_email_send_rate_limit" } });
  expect((await pedirCodigo(cl(), "a@b.mx", "secreto12", captcha)).ok).toBe(false);
  expect(c.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
});
it("verificarCodigo usa el tipo email", async () => {
  await verificarCodigo(cl(), "a@b.mx", "123456");
  expect(c.auth.verifyOtp).toHaveBeenCalledWith({ email: "a@b.mx", token: "123456", type: "email" });
});
it("crearCuenta: contraseña corta no llama a Supabase", async () => {
  expect((await crearCuenta(cl(), "a@b.mx", "corta", captcha)).ok).toBe(false);
  expect(c.auth.signUp).not.toHaveBeenCalled();
});
it("crearCuenta manda el regreso a /auth/callback", async () => {
  await crearCuenta(cl(), "a@b.mx", "secreto12", captcha);
  expect(c.auth.signUp).toHaveBeenCalledWith({ email: "a@b.mx", password: "secreto12", options: { emailRedirectTo: `${location.origin}/auth/callback`, captchaToken: "t1" } });
});
it("normaliza el correo con trim y minúsculas", async () => {
  await reenviarCodigo(cl(), "  A@B.MX ", captcha);
  expect(c.auth.signInWithOtp).toHaveBeenCalledWith({ email: "a@b.mx", options: { shouldCreateUser: false, captchaToken: "t1" } });
});
it("pedirRecuperacion responde ok aunque Supabase diga que no existe", async () => {
  c.auth.resetPasswordForEmail.mockResolvedValue({ data: {}, error: { code: "user_not_found" } });
  expect(await pedirRecuperacion(cl(), "nadie@b.mx", captcha)).toEqual({ ok: true });
});
it("pedirRecuperacion: el límite de envío por correo da ok (delataría que la cuenta existe)", async () => {
  c.auth.resetPasswordForEmail.mockResolvedValue({ data: {}, error: { code: "over_email_send_rate_limit" } });
  expect(await pedirRecuperacion(cl(), "a@b.mx", captcha)).toEqual({ ok: true });
});
it("pedirRecuperacion falla por captcha, por límite de peticiones y sin red", async () => {
  for (const error of [{ code: "captcha_failed" }, { code: "over_request_rate_limit" }, { message: "Failed to fetch" }]) {
    c.auth.resetPasswordForEmail.mockResolvedValue({ data: {}, error });
    expect((await pedirRecuperacion(cl(), "a@b.mx", async () => undefined)).ok).toBe(false);
  }
});
it("crearCuenta: el límite de envío por correo da ok (el primer correo ya salió)", async () => {
  c.auth.signUp.mockResolvedValue({ data: {}, error: { code: "over_email_send_rate_limit" } });
  expect(await crearCuenta(cl(), "a@b.mx", "secreto12", captcha)).toEqual({ ok: true });
});
it("pedirRecuperacion manda el regreso a /auth/nueva-contrasena", async () => {
  await pedirRecuperacion(cl(), "a@b.mx", captcha);
  expect(c.auth.resetPasswordForEmail).toHaveBeenCalledWith("a@b.mx", { redirectTo: `${location.origin}/auth/nueva-contrasena`, captchaToken: "t1" });
});
it("sin captcha, captchaToken va undefined", async () => {
  await reenviarCodigo(cl(), "a@b.mx", async () => undefined);
  expect(c.auth.signInWithOtp).toHaveBeenCalledWith({ email: "a@b.mx", options: { shouldCreateUser: false, captchaToken: undefined } });
});
it("entrarCon manda el regreso a /auth/callback", async () => {
  await entrarCon(cl(), "github");
  expect(c.auth.signInWithOAuth).toHaveBeenCalledWith({ provider: "github", options: { redirectTo: `${location.origin}/auth/callback` } });
});
it("cambiarContrasena: corta no llama a Supabase; válida actualiza", async () => {
  expect((await cambiarContrasena(cl(), "corta")).ok).toBe(false);
  expect(c.auth.updateUser).not.toHaveBeenCalled();
  expect(await cambiarContrasena(cl(), "secreto12")).toEqual({ ok: true });
  expect(c.auth.updateUser).toHaveBeenCalledWith({ password: "secreto12" });
});
it("salir cierra solo la sesión local", async () => {
  await salir(cl());
  expect(c.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
});

// Los enlaces de correo y Google/GitHub regresan con los tokens en el hash de la URL.
const vigente = () => token({ exp: Math.floor(Date.now() / 1000) + 3600 });
const vencido = () => token({ exp: Math.floor(Date.now() / 1000) - 60 });

it("sesionDeUrl abre la sesión de la URL y borra los tokens sin dejar otra entrada en el historial", async () => {
  const t = vigente();
  history.replaceState(null, "", `/auth/callback?x=1#access_token=${t}&refresh_token=RRR&type=signup`);
  const entradas = history.length;
  await sesionDeUrl(cl());
  expect(c.auth.setSession).toHaveBeenCalledWith({ access_token: t, refresh_token: "RRR" });
  expect(location.hash).toBe("");
  expect(location.pathname + location.search).toBe("/auth/callback?x=1");
  expect(history.length).toBe(entradas);
});
it("sesionDeUrl borra los tokens antes de esperar a Supabase", () => {
  history.replaceState(null, "", `/auth/callback#access_token=${vigente()}&refresh_token=RRR`);
  c.auth.setSession.mockReturnValue(new Promise(() => {})); // nunca responde
  void sesionDeUrl(cl());
  expect(location.hash).toBe("");
});
it("sesionDeUrl no abre sesión con una dirección vieja (token vencido), pero sí la limpia", async () => {
  history.replaceState(null, "", `/auth/callback#access_token=${vencido()}&refresh_token=RRR`);
  await sesionDeUrl(cl());
  expect(c.auth.setSession).not.toHaveBeenCalled();
  expect(location.hash).toBe("");
});
it("sesionDeUrl con un token ilegible o sin refresh_token limpia la dirección y no abre sesión", async () => {
  history.replaceState(null, "", "/auth/callback#access_token=AAA&refresh_token=RRR");
  await sesionDeUrl(cl());
  expect(location.hash).toBe("");
  history.replaceState(null, "", `/auth/callback#access_token=${vigente()}`);
  await sesionDeUrl(cl());
  expect(location.hash).toBe("");
  expect(c.auth.setSession).not.toHaveBeenCalled();
});
it("sesionDeUrl sin tokens (o con un error en la URL) no hace nada", async () => {
  history.replaceState(null, "", "/auth/callback#error=access_denied&error_code=otp_expired");
  await sesionDeUrl(cl());
  expect(c.auth.setSession).not.toHaveBeenCalled();
  expect(location.hash).toBe("#error=access_denied&error_code=otp_expired");
});
