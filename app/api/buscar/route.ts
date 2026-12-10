import { obtenerIndice } from '@/lib/buscar/indice'

// Índice de búsqueda: sin datos de usuarios. Las noticias y eventos salen de la misma caché que /novedades.
export async function GET() {
  return Response.json(await obtenerIndice())
}
