import { readdirSync, writeFileSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import { pages, site } from './site/config.ts'
import { footer, head, header } from './site/partials.ts'
import { plans } from './site/plans.ts'

const root = import.meta.dirname
const htmlFiles = readdirSync(root).filter((f) => f.endsWith('.html'))

/** Fills <!--head-->, <!--header-->, <!--footer--> and <!--plan:name--> in every page, and {{key}} from the site config. */
function partials(relative: boolean): Plugin {
  return {
    name: 'zef-partials',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const page = basename(ctx.filename, '.html')
        let out = html
          .replace('<!--head-->', () => head(page))
          .replace('<!--header-->', () => header(page))
          .replace('<!--footer-->', () => footer())
          .replace(/<!--plan:([\w-]+)-->/g, (_, name: string) => {
            if (!plans[name]) throw new Error(`No plan called "${name}" in site/plans.ts, wanted by ${page}.html`)
            return plans[name]()
          })
          .replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
            const value = (site as unknown as Record<string, unknown>)[key]
            if (typeof value !== 'string') throw new Error(`Unknown {{${key}}} in ${page}.html`)
            return value
          })
        // Preview builds are opened from a folder, so page links become plain relative files.
        if (relative) {
          out = out.replace(
            '</title>',
            '</title>\n<meta name="claude:search" content="Website draft for Zef, the business platform by Zilios: a home page drawn as a floor plan, following one small business through one working day, and pages for Accounts, Tracker, Workspace, People, ZI, pricing, security and booking a walkthrough. Most pages have a working demo, such as an invoice that posts its own double entry.">',
          )
          out = out.replace(/href="\/([a-z0-9-]*)(#[\w-]+)?"/g, (whole, slug: string, hash = '') =>
            slug === '' ? `href="index.html${hash}"` : slug in pages ? `href="${slug}.html${hash}"` : whole,
          )
        }
        return out
      },
    },
  }
}

function sitemap(): Plugin {
  let outDir = 'dist'
  return {
    name: 'zef-sitemap',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const urls = Object.keys(pages)
        .filter((p) => p !== '404')
        .map((p) => `  <url><loc>${site.url}${p === 'index' ? '/' : `/${p}`}</loc></url>`)
      writeFileSync(
        resolve(outDir, 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
      )
      writeFileSync(resolve(outDir, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`)
    },
  }
}

export default defineConfig(({ mode }) => ({
  root,
  base: mode === 'preview' ? './' : '/',
  appType: 'mpa',
  plugins: [partials(mode === 'preview'), sitemap()],
  server: { port: 5177, strictPort: true },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    rollupOptions: { input: Object.fromEntries(htmlFiles.map((f) => [basename(f, '.html'), resolve(root, f)])) },
  },
}))
