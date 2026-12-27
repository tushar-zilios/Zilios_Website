import { pages, site } from './config.ts'
import { sprite } from './icons.ts'

const nav = [
  ['accounts', 'Accounts'],
  ['tracker', 'Tracker'],
  ['workspace', 'Workspace'],
  ['zi', 'ZI'],
  ['pricing', 'Pricing'],
] as const

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

export function head(page: string): string {
  const meta = pages[page]
  if (!meta) throw new Error(`No entry in site/config.ts for page "${page}"`)
  const path = page === 'index' ? '/' : `/${page}`
  const robots = page === '404' ? '\n<meta name="robots" content="noindex">' : ''
  const structured =
    page === 'index'
      ? `\n<script type="application/ld+json">${JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: site.name,
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web browser',
          url: site.url,
          description: meta.description,
          publisher: { '@type': 'Organization', name: site.company, url: site.url },
        })}</script>`
      : ''
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.description)}">${robots}
<link rel="canonical" href="${site.url}${path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${site.name}">
<meta property="og:title" content="${esc(meta.title)}">
<meta property="og:description" content="${esc(meta.description)}">
<meta property="og:url" content="${site.url}${path}">
<meta property="og:image" content="${site.url}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A floor plan with thick black walls and coloured rooms, beside the words: The whole business, under one roof.">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/owl.svg" type="image/svg+xml">
<link rel="alternate icon" href="/favicon.png" type="image/png">
<link rel="preload" href="/fonts/anek-latin.woff2" as="font" type="font/woff2" crossorigin>${structured}
<script>var d=document.documentElement,t;d.classList.add('js');try{t=localStorage.getItem('zef-theme')}catch(e){}d.dataset.theme=t||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')</script>`
}

export function header(page: string): string {
  const links = nav
    .map(([slug, label]) => `<li><a class="in-${slug}" href="/${slug}"${slug === page ? ' aria-current="page"' : ''}>${label}</a></li>`)
    .join('')
  // The plan in the bar is rendered in Blender (brand/floorplan.py), one picture per room.
  const room = ['accounts', 'tracker', 'workspace', 'zi'].includes(page) ? page : 'hall'
  return `${sprite()}
<a class="skip" href="#main">Skip to the content</a>
<header class="board">
  <a class="brand" href="/" aria-label="Zef, home"><img src="/owl.svg" alt="" width="38" height="38"><span>Zef</span></a>
  <nav id="menu" aria-label="Main">
    <ul>${links}</ul>
    <button class="menu-map" type="button" aria-haspopup="dialog">Floor plan in 3D</button>
    <button class="menu-theme" type="button" aria-pressed="false">Dark mode</button>
    <a class="menu-signin" href="${site.appUrl}">Sign in</a>
  </nav>
  <div class="board-end">
    <button class="here" type="button" aria-haspopup="dialog" aria-label="Open the floor plan in 3D" title="Open the floor plan in 3D"><img src="/map/${room}.png" alt="" width="72" height="46"></button>
    <button class="theme" type="button" aria-pressed="false" aria-label="Switch to dark mode" title="Switch to dark mode"><svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.500 10.500Z"/></svg><svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.500"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.900 4.900 7 7M17 17l2.100 2.100M4.900 19.100 7 17M17 7l2.100-2.100"/></svg></button>
    <a class="signin" href="${site.appUrl}">Sign in</a>
    <a class="btn btn-ink" href="/walkthrough"${page === 'walkthrough' ? ' aria-current="page"' : ''}>Book a walkthrough</a>
    <button class="menu-button" type="button" aria-expanded="false" aria-controls="menu"><svg class="i"><use href="#i-menu"/></svg><span>Menu</span></button>
  </div>
</header>`
}

export function footer(): string {
  const contact = site.contactEmail
    ? `<li><a href="mailto:${site.contactEmail}">${site.contactEmail}</a></li>`
    : ''
  return `<footer class="pavement">
  <div class="pavement-in">
    <p class="pavement-say">Zef is made by ${site.company} in India.</p>
    <nav aria-label="All pages">
      <ul>
        ${nav.map(([slug, label]) => `<li><a href="/${slug}">${label}</a></li>`).join('')}
        <li><a href="/security">Security</a></li>
        <li><a href="/walkthrough">Book a walkthrough</a></li>
        <li><a href="${site.appUrl}">Sign in</a></li>
        ${contact}
      </ul>
    </nav>
    <p class="pavement-note">Northwind Studio and everyone in it are made up. The figures on this site are an example and they do add up.</p>
  </div>
</footer>`
}
