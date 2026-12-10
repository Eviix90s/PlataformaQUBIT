import type { CategoriaNovedad } from './tipos'

export interface Fuente { nombre: string; url: string; categoria: CategoriaNovedad; idioma: 'es' | 'en'; esGoogleNoticias?: boolean }

const f = (nombre: string, url: string, categoria: CategoriaNovedad, idioma: 'es' | 'en' = 'es'): Fuente => ({ nombre, url, categoria, idioma })

// Medios con feed propio: traen la imagen de la nota (Google Noticias no la da, por eso ya no se usa).
export const FUENTES: Fuente[] = [
  f('Xataka', 'https://www.xataka.com/tag/inteligencia-artificial/rss2.xml', 'ia'),
  f('Xataka México', 'https://www.xataka.com.mx/tag/inteligencia-artificial/rss2.xml', 'ia'),
  f('Genbeta', 'https://www.genbeta.com/tag/inteligencia-artificial/rss2.xml', 'ia'),
  f("WWWhat's new", 'https://wwwhatsnew.com/category/inteligencia-artificial/feed/', 'ia'),
  f('Google AI Blog', 'https://blog.google/technology/ai/rss/', 'ia', 'en'),
  f('NVIDIA Blog', 'https://blogs.nvidia.com/feed/', 'ia', 'en'),
  f('OpenAI', 'https://openai.com/news/rss.xml', 'ia', 'en'),
  f('The Verge', 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml', 'ia', 'en'),
  f('WeLiveSecurity', 'https://www.welivesecurity.com/es/rss/feed/', 'ciberseguridad'),
  f('MuySeguridad', 'https://www.muyseguridad.net/feed/', 'ciberseguridad'),
  f('Una al Día', 'https://unaaldia.hispasec.com/feed', 'ciberseguridad'),
  f('Genbeta', 'https://www.genbeta.com/tag/ciberseguridad/rss2.xml', 'ciberseguridad'),
  f('The Hacker News', 'https://feeds.feedburner.com/TheHackersNews', 'ciberseguridad', 'en'),
  f('Xataka', 'https://www.xataka.com/tag/automatizacion/rss2.xml', 'automatizacion'),
  f('n8n Blog', 'https://blog.n8n.io/rss/', 'automatizacion', 'en'),
  f('Zapier Blog', 'https://zapier.com/blog/feeds/latest/', 'automatizacion', 'en'),
  f('Ubunlog', 'https://ubunlog.com/feed/', 'linux'),
  f('Linux Adictos', 'https://www.linuxadictos.com/feed', 'linux'),
  f('MuyLinux', 'https://www.muylinux.com/feed/', 'linux'),
  f('OMG! Ubuntu', 'https://www.omgubuntu.co.uk/feed', 'linux', 'en'),
]

export const URLS_DEVPOST = ['Machine Learning/AI', 'Cybersecurity'].map(
  (tema) => `https://devpost.com/api/hackathons?status[]=upcoming&status[]=open&order_by=deadline&per_page=10&themes[]=${encodeURIComponent(tema)}`,
)

// API pública de los Google Developer Groups: no filtra por país, así que se piden los eventos vigentes y se filtra México aquí.
export const URLS_GDG = [1, 2].map(
  (p) => `https://gdg.community.dev/api/event/?status=Live&page_size=500&page=${p}&fields=title,start_date,url,cropped_picture_url,city,chapter`,
)
