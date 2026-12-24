// Generates the promo site's /docs section from the repo's docs/ markdown, so every
// theme, city and development doc reads on the website as well as on GitHub. For each
// docs/**/*.md it writes a Jekyll collection page under site/_docs/, rewriting image
// paths to a copied-in mirror (site/assets/docs/) and inter-doc links to /docs/ URLs so
// the site stays self-hosted. Both outputs are generated (gitignored); rerun after
// editing docs. Run via tools/sync-site-docs.sh.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, existsSync, rmSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const docsDir = join(root, 'docs')
const outDocs = join(root, 'site', '_docs')
const outAssets = join(root, 'site', 'assets', 'docs')
const repo = 'Slavetomints/claude-code-themes'

// Root-level guides that live outside docs/ but belong in the docs section.
const rootGuides = [
  { file: 'CONTRIBUTING.md', slug: 'contributing' },
  { file: 'CODE_OF_CONDUCT.md', slug: 'code-of-conduct' },
  { file: 'SECURITY.md', slug: 'security' },
]

// Which group a doc belongs to, for the sidebar, and its order.
const groupFor = (key: string): { key: string; label: string; order: number } => {
  if (key === 'install') return { key: 'install', label: 'Install', order: 1 }
  if (key === 'cities') return { key: 'cities', label: 'City', order: 3 }
  if (key === 'guides') return { key: 'guides', label: 'Contributing', order: 4 }
  return { key: 'themes', label: 'Themes', order: 2 }
}
const groupOfDoc = (rel: string): string =>
  rel.startsWith('install/') ? 'install'
    : rel.startsWith('cities/') ? 'cities'
    : rel.startsWith('development/') ? 'guides'
    : 'themes'

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.md') ? [p] : []
  })

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')

const rootGuideSlug = new Map(rootGuides.map((g) => [join(root, g.file), g.slug]))
const assetsToCopy = new Set<string>()
const missing: string[] = []
const searchIndex: { title: string; url: string; group: string; text: string }[] = []

/**
 * Markdown to plain text for the client-side search index: the whole page, so a word near
 * the end of a long doc finds it. Code blocks, images, link targets and HTML tags are
 * dropped; the docs are small, so the index stays small too.
 */
const plain = (md: string) =>
  md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*_`|~-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** Rewrite one doc's body: pull the H1 as the title, fix image and inter-doc links. */
const transform = (abs: string, body: string): { title: string; out: string } => {
  const relFromDocs = relative(docsDir, abs)
  let title = relFromDocs.replace(/\.md$/, '')
  // Title from the first H1, which is then dropped (the layout prints it).
  let out = body.replace(/^#\s+(.+?)\s*$/m, (_m, h1: string) => {
    title = h1.trim()
    return ''
  })

  // Images: ](../../assets/<path>) or ](assets/<path>) -> ](/assets/docs/<path>), copied in.
  out = out.replace(/\]\(((?:\.\.\/)*)assets\/([^)]+)\)/g, (_m, _dots: string, path: string) => {
    const rel = `assets/${path}`
    if (existsSync(join(root, rel))) assetsToCopy.add(rel)
    else missing.push(`${relFromDocs}: ${rel}`)
    return `](/assets/docs/${path})`
  })

  // Inter-doc and repo links: resolve relative to the doc, then map to a /docs/ URL
  // (if it lands in docs/) or a GitHub blob URL (README, CONTRIBUTING, anything else).
  out = out.replace(/\]\((?!https?:|\/|#)([^)]+?\.md)(#[^)]+)?\)/g, (_m, target: string, anchor = '') => {
    const resolved = resolve(dirname(abs), target)
    if (resolved === docsDir || resolved.startsWith(docsDir + '/')) {
      const r = relative(docsDir, resolved).replace(/\.md$/, '')
      return `](/docs/${r}/${anchor})`
    }
    const guideSlug = rootGuideSlug.get(resolved)
    if (guideSlug) return `](/docs/${guideSlug}/${anchor})`
    const r = relative(root, resolved)
    return `](https://github.com/${repo}/blob/main/${r}${anchor})`
  })

  // Any other relative link is a repo file (LICENSE, etc.) not rendered on the site;
  // send it to GitHub. Runs last, so it skips the /docs/, /assets/docs/ and https URLs
  // the rewrites above already produced.
  out = out.replace(/\]\((?!https?:|\/|#|mailto:)([^)]+?)(#[^)]+)?\)/g, (_m, target: string, anchor = '') => {
    const r = relative(root, resolve(dirname(abs), target))
    return `](https://github.com/${repo}/blob/main/${r}${anchor})`
  })

  return { title, out: out.replace(/^\n+/, '') }
}

// Clean and regenerate.
rmSync(outDocs, { recursive: true, force: true })
rmSync(outAssets, { recursive: true, force: true })
mkdirSync(outDocs, { recursive: true })

type Job = { abs: string; destRel: string; slug: string; groupKey: string; sourceRel: string }
const jobs: Job[] = []
for (const abs of walk(docsDir).sort()) {
  const rel = relative(docsDir, abs)
  jobs.push({ abs, destRel: rel, slug: rel.replace(/\.md$/, ''), groupKey: groupOfDoc(rel), sourceRel: `docs/${rel}` })
}
for (const g of rootGuides) {
  const abs = join(root, g.file)
  if (existsSync(abs)) jobs.push({ abs, destRel: `${g.slug}.md`, slug: g.slug, groupKey: 'guides', sourceRel: g.file })
}

for (const job of jobs) {
  const g = groupFor(job.groupKey)
  const { title, out } = transform(job.abs, readFileSync(job.abs, 'utf8'))
  const dest = join(outDocs, job.destRel)
  mkdirSync(dirname(dest), { recursive: true })
  const fm = [
    '---',
    'layout: doc',
    `title: "${esc(title)}"`,
    `doc_group: ${g.key}`,
    `doc_group_label: ${g.label}`,
    `doc_group_order: ${g.order}`,
    `source: ${job.sourceRel}`,
    `slug: ${job.slug}`,
    '---',
    '',
  ].join('\n')
  writeFileSync(dest, fm + out)
  searchIndex.push({ title, url: `/docs/${job.slug}/`, group: g.label, text: plain(out) })
}

// Copy only the referenced assets, preserving their path under assets/.
for (const rel of assetsToCopy) {
  const dest = join(outAssets, rel.slice('assets/'.length))
  mkdirSync(dirname(dest), { recursive: true })
  copyFileSync(join(root, rel), dest)
}

mkdirSync(outAssets, { recursive: true })
writeFileSync(join(outAssets, 'search-index.json'), JSON.stringify(searchIndex))

if (missing.length) {
  console.error('Missing images referenced by docs:')
  for (const m of missing) console.error('  ' + m)
  process.exit(1)
}

console.log(`Generated ${jobs.length} doc pages and copied ${assetsToCopy.size} images into the site.`)
