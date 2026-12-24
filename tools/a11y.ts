// Checks the built site's accessibility: serves site/_site, opens every page in headless
// Chromium at a desktop and a phone width, runs axe-core on it, and checks that nothing
// scrolls sideways at 320px. Fails on any serious or critical axe violation, or a page wider
// than the phone. Reduced motion is on, so nothing is measured halfway through a fade.
// Usage: node tools/a11y.ts [site/_site]. Needs `npm ci` and `npx playwright install chromium-headless-shell`.
/// <reference lib="dom" />
import { readFileSync, readdirSync, statSync, existsSync, createReadStream } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { extname, join, relative } from 'node:path'
import type { AddressInfo } from 'node:net'

import { chromium } from 'playwright'

const site = process.argv[2] ?? 'site/_site'
const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')

const TYPES: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
}

const server = createServer((req, res) => {
  let file = join(site, decodeURIComponent((req.url ?? '/').split('?')[0]!))
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  if (!existsSync(file)) {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
  createReadStream(file).pipe(res)
}).listen(0)
const base = `http://localhost:${(server.address() as AddressInfo).port}`

const pages: string[] = []
const walk = (dir: string) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) walk(p)
    else if (e.name.endsWith('.html')) pages.push('/' + relative(site, p).replace(/index\.html$/, ''))
  }
}
walk(site)

type Finding = { rule: string; impact: string; page: string; width: number; nodes: number; target: string; help: string }
const findings: Finding[] = []
const tooWide: string[] = []

const browser = await chromium.launch()
for (const width of [1280, 375, 320]) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
  for (const p of pages) {
    await page.goto(base + p, { waitUntil: 'load' })
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    if (width < 1000 && extra > 0) tooWide.push(`${p} at ${width}px is ${extra}px too wide`)
    if (width === 320) continue
    await page.addScriptTag({ content: axe })
    const result = (await page.evaluate(() => (window as unknown as { axe: { run: () => Promise<unknown> } }).axe.run())) as {
      violations: { id: string; impact: string; help: string; nodes: { target: string[] }[] }[]
    }
    for (const v of result.violations) {
      if (v.impact !== 'serious' && v.impact !== 'critical') continue
      findings.push({ rule: v.id, impact: v.impact, page: p, width, nodes: v.nodes.length, target: v.nodes[0]?.target.join(' ') ?? '', help: v.help })
    }
  }
  await page.close()
}
await browser.close()
server.close()

for (const f of findings) console.log(`${f.impact}: ${f.rule} on ${f.page} at ${f.width}px (${f.nodes}x, e.g. ${f.target}): ${f.help}`)
for (const t of tooWide) console.log(`scrolls sideways: ${t}`)
console.log(`${pages.length} pages at 1280, 375 and 320px: ${findings.length} serious or critical axe findings, ${tooWide.length} pages too wide.`)
if (findings.length || tooWide.length) process.exit(1)
