import { expect, it } from "vitest";
import { mensajeError } from "@/lib/cuenta/errores";
it.each([
  ["invalid_credentials", "Correo o contraseña incorrectos."],
  ["email_not_confirmed", "Falta confirmar tu correo. Revisa tu bandeja y abre el enlace que te enviamos."],
  ["otp_expired", "El código no es correcto o ya venció. Pide uno nuevo."],
  ["over_email_send_rate_limit", "Enviamos demasiados correos en poco tiempo. Espera un minuto e inténtalo de nuevo."],
  ["over_request_rate_limit", "Demasiados intentos. Espera un minuto e inténtalo de nuevo."],
  ["weak_password", "La contraseña debe tener al menos 8 caracteres."],
  ["same_password", "La nueva contraseña debe ser distinta de la anterior."],
  ["captcha_failed", "No pudimos comprobar que eres una persona. Recarga la página e inténtalo de nuevo."],
])("%s", (code, texto) => expect(mensajeError({ code })).toBe(texto));
it("un error desconocido da un mensaje general, sin texto en inglés", () =>
  expect(mensajeError({ code: "x", message: "Database error" })).toBe("Algo salió mal. Inténtalo de nuevo."));
it("user_already_exists no revela que el correo existe", () =>
  expect(mensajeError({ code: "user_already_exists" })).toBe("Algo salió mal. Inténtalo de nuevo."));
it("un código que coincide con una propiedad heredada (constructor) da el mensaje general", () =>
  expect(mensajeError({ code: "constructor" })).toBe("Algo salió mal. Inténtalo de nuevo."));
it("sin error da el mensaje general", () => {
  expect(mensajeError(null)).toBe("Algo salió mal. Inténtalo de nuevo.");
  expect(mensajeError(undefined)).toBe("Algo salió mal. Inténtalo de nuevo.");
});
