// Checks the built site's accessibility: serves site/_site, opens every page in headless
// Chromium at a desktop and a phone width, runs axe-core on it, and checks that nothing
// scrolls sideways at 320px. Fails on any serious or critical axe violation, or a page wider
// than the phone. Reduced motion is on, so nothing is measured halfway through a fade.
// Usage: node tools/a11y.ts [site/_site]. Needs `npm ci` and `npx playwright install chromium-headless-shell`.
/// <reference lib="dom" />
import { readFileSync, readdirSync, createReadStream } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { extname, join, relative, sep } from 'node:path'
import type { AddressInfo } from 'node:net'

import { chromium } from 'playwright'

const site = process.argv[2] ?? 'site/_site'
const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')

const TYPES: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.xml': 'application/xml',
  '.txt': 'text/plain', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
}
// Every file in the built site, by the URL path it's served at: requests are looked up here,
// so nothing a request says ever reaches the filesystem.
const files = new Map<string, string>()
const pages: string[] = []
const walk = (dir: string) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) walk(p)
    else {
      const url = '/' + relative(site, p).split(sep).join('/')
      files.set(url, p)
      if (e.name === 'index.html') files.set(url.slice(0, -'index.html'.length), p)
      if (e.name.endsWith('.html')) pages.push(url.replace(/index\.html$/, ''))
    }
  }
}
walk(site)

const server = createServer((req, res) => {
  let path: string
  try {
    path = decodeURIComponent((req.url ?? '/').split('?')[0]!)
  } catch {
    res.writeHead(400).end()
    return
  }
  const file = files.get(path) ?? files.get(path + '/')
  if (!file) {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
  createReadStream(file).pipe(res)
}).listen(0)
const base = `http://localhost:${(server.address() as AddressInfo).port}`


type Finding = { rule: string; impact: string; page: string; width: number; nodes: number; target: string; help: string }
const findings: Finding[] = []
const tooWide: string[] = []
const widePages = new Set<string>()

const browser = await chromium.launch()
for (const width of [1280, 375, 320]) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
  for (const p of pages) {
    await page.goto(base + p, { waitUntil: 'load' })
    // Fonts arriving can change what overflows, and app.js looks again when they do: wait for both.
    await page.evaluate(() => document.fonts.ready.then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))))
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    if (width < 1000 && extra > 0) {
      tooWide.push(`${p} at ${width}px is ${extra}px too wide`)
      widePages.add(p)
    }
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
console.log(`${pages.length} pages at 1280, 375 and 320px: ${findings.length} serious or critical axe findings, ${widePages.size} pages too wide.`)
if (findings.length || tooWide.length) process.exit(1)
