const GENERAL = "Algo salió mal. Inténtalo de nuevo.";

const MENSAJES: Record<string, string> = {
  invalid_credentials: "Correo o contraseña incorrectos.",
  email_not_confirmed: "Falta confirmar tu correo. Revisa tu bandeja y abre el enlace que te enviamos.",
  otp_expired: "El código no es correcto o ya venció. Pide uno nuevo.",
  over_email_send_rate_limit: "Enviamos demasiados correos en poco tiempo. Espera un minuto e inténtalo de nuevo.",
  over_request_rate_limit: "Demasiados intentos. Espera un minuto e inténtalo de nuevo.",
  weak_password: "La contraseña debe tener al menos 8 caracteres.",
  same_password: "La nueva contraseña debe ser distinta de la anterior.",
  captcha_failed: "No pudimos comprobar que eres una persona. Recarga la página e inténtalo de nuevo.",
};

// user_already_exists y cualquier código desconocido caen en el mensaje general: no revelan si el correo existe.
export function mensajeError(e: { code?: string; message?: string } | null | undefined): string {
  return (e?.code && Object.hasOwn(MENSAJES, e.code) && MENSAJES[e.code]) || GENERAL;
}
