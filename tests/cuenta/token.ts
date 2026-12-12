// Tokens y sesiones de prueba: el payload del access_token lleva aal y amr, como los de Supabase.
export const token = (payload: object) => `e30.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.firma`;

export const sesionCon = (metodos: string[], aal: "aal1" | "aal2" = "aal1", email = "a@b.mx") => ({
  access_token: token({ aal, amr: metodos.map((method) => ({ method, timestamp: 1 })) }),
  user: { email },
});
