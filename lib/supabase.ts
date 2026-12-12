import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type Cliente = SupabaseClient;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const clave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Sin variables (build, pruebas) no hay cliente y nada se rompe.
export const supabase: Cliente | null = url && clave ? createClient(url, clave) : null;
