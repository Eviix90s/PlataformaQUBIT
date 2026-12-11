// Convierte una foto en portada de curso o de módulo: 1920 × 1280 (3:2), WebP.
// Uso: node scripts/portada.mjs <foto> <destino.webp>
// Ejemplo: node scripts/portada.mjs foto.jpg public/cursos/ia-generativa-m1.webp
// Después hay que registrar la portada en components/curso/datos.ts con su encuadre y su foco.
// Esos dos se ponen a ojo: se probó calcularlos con las estrategias "attention" y "entropy" de sharp y fallaban
// (en una foto con texto arriba elegían las teclas de abajo).
import sharp from 'sharp'

const [origen, destino] = process.argv.slice(2)
if (!origen || !destino) {
  console.error('Uso: node scripts/portada.mjs <foto> <destino.webp>')
  process.exit(1)
}
// Todas las portadas llevan la misma proporción (3:2): el desplazamiento del banner se calcula con ella (globals.css).
const info = await sharp(origen).resize({ width: 1920, height: 1280, fit: 'cover' }).webp({ quality: 76 }).toFile(destino)
console.log(`${destino}: ${info.width} × ${info.height}, ${Math.round(info.size / 1024)} KB`)
