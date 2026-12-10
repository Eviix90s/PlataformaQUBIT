import type { CategoriaNovedad } from './tipos'

export interface Fuente { nombre: string; url: string; categoria: CategoriaNovedad; idioma: 'es' | 'en'; esGoogleNoticias?: boolean }

const f = (nombre: string, url: string, categoria: CategoriaNovedad, idioma: 'es' | 'en' = 'es'): Fuente => ({ nombre, url, categoria, idioma })

// Medios y blogs oficiales con feed propio: traen la imagen de la nota (Google Noticias no la da, por eso ya no se usa).
// Los blogs oficiales también van en OFICIALES (redes.ts) con el mismo nombre.
export const FUENTES: Fuente[] = [
  f('Xataka', 'https://www.xataka.com/tag/inteligencia-artificial/rss2.xml', 'ia'),
  f('Xataka México', 'https://www.xataka.com.mx/tag/inteligencia-artificial/rss2.xml', 'ia'),
  f('Genbeta', 'https://www.genbeta.com/tag/inteligencia-artificial/rss2.xml', 'ia'),
  f("WWWhat's new", 'https://wwwhatsnew.com/category/inteligencia-artificial/feed/', 'ia'),
  f('Google AI Blog', 'https://blog.google/technology/ai/rss/', 'ia', 'en'),
  f('NVIDIA Blog', 'https://blogs.nvidia.com/feed/', 'ia', 'en'),
  f('OpenAI', 'https://openai.com/news/rss.xml', 'ia', 'en'),
  f('Google DeepMind', 'https://deepmind.google/blog/rss.xml', 'ia', 'en'),
  f('Microsoft', 'https://blogs.microsoft.com/feed/', 'ia', 'en'),
  f('Meta', 'https://about.fb.com/news/feed/', 'ia', 'en'),
  f('AWS', 'https://aws.amazon.com/blogs/machine-learning/feed/', 'ia', 'en'),
  f('Hugging Face', 'https://huggingface.co/blog/feed.xml', 'ia', 'en'),
  f('Mistral AI', 'https://mistral.ai/rss.xml', 'ia', 'en'),
  f('GitHub', 'https://github.blog/ai-and-ml/feed/', 'ia', 'en'),
  f('The Verge', 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml', 'ia', 'en'),
  f('WeLiveSecurity', 'https://www.welivesecurity.com/es/rss/feed/', 'ciberseguridad'),
  f('MuySeguridad', 'https://www.muyseguridad.net/feed/', 'ciberseguridad'),
  f('Una al Día', 'https://unaaldia.hispasec.com/feed', 'ciberseguridad'),
  f('Genbeta', 'https://www.genbeta.com/tag/ciberseguridad/rss2.xml', 'ciberseguridad'),
  f('The Hacker News', 'https://feeds.feedburner.com/TheHackersNews', 'ciberseguridad', 'en'),
  f('CISA', 'https://www.cisa.gov/news.xml', 'ciberseguridad', 'en'),
  f('Kali Linux', 'https://www.kali.org/rss.xml', 'ciberseguridad', 'en'),
  f('Microsoft Security', 'https://www.microsoft.com/en-us/security/blog/feed/', 'ciberseguridad', 'en'),
  f('Google Seguridad', 'https://blog.google/technology/safety-security/rss/', 'ciberseguridad', 'en'),
  f('Cloudflare', 'https://blog.cloudflare.com/rss/', 'ciberseguridad', 'en'),
  f('Xataka', 'https://www.xataka.com/tag/automatizacion/rss2.xml', 'automatizacion'),
  f('n8n Blog', 'https://blog.n8n.io/rss/', 'automatizacion', 'en'),
  f('Zapier Blog', 'https://zapier.com/blog/feeds/latest/', 'automatizacion', 'en'),
  f('Power Automate', 'https://powerautomate.microsoft.com/en-us/blog/feed/', 'automatizacion', 'en'),
  f('Ubunlog', 'https://ubunlog.com/feed/', 'linux'),
  f('Linux Adictos', 'https://www.linuxadictos.com/feed', 'linux'),
  f('MuyLinux', 'https://www.muylinux.com/feed/', 'linux'),
  f('OMG! Ubuntu', 'https://www.omgubuntu.co.uk/feed', 'linux', 'en'),
  f('Ubuntu', 'https://ubuntu.com/blog/feed', 'linux', 'en'),
  f('Fedora Magazine', 'https://fedoramagazine.org/feed/', 'linux', 'en'),
  f('Red Hat', 'https://www.redhat.com/en/rss/blog', 'linux', 'en'),
]

export const URLS_DEVPOST = ['Machine Learning/AI', 'Cybersecurity'].map(
  (tema) => `https://devpost.com/api/hackathons?status[]=upcoming&status[]=open&order_by=deadline&per_page=10&themes[]=${encodeURIComponent(tema)}`,
)

// API pública de los Google Developer Groups: no filtra por país, así que se piden los eventos vigentes y se filtra México aquí.
export const URLS_GDG = [1, 2].map(
  (p) => `https://gdg.community.dev/api/event/?status=Live&page_size=500&page=${p}&fields=title,start_date,url,cropped_picture_url,city,chapter`,
)
