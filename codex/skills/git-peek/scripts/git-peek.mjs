import { writeFile, mkdir, unlink } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { peek } from './graph.mjs'

const args = process.argv.slice(2)
const options = {}
for (let i = 0; i < args.length; i++) {
  const key = args[i]
  if (!['--output', '--image', '--path', '--limit'].includes(key) || !args[i + 1] || args[i + 1].startsWith('--')) {
    console.error('Usage: node git-peek.mjs --output <file.html> [--image <file.png>] [--path <repo>] [--limit <3-40>]')
    process.exit(2)
  }
  options[key] = args[++i]
}
if (!options['--output'] || (options['--limit'] && (!/^\d+$/.test(options['--limit']) || +options['--limit'] < 3 || +options['--limit'] > 40))) {
  console.error('An output path and a limit between 3 and 40 are required.')
  process.exit(2)
}
const result = await peek(options['--path'], options['--limit'])
if (result.error) { console.error(result.error); process.exit(1) }
const output = resolve(options['--output'])
const imagePath = options['--image'] ? resolve(options['--image']) : null
if (imagePath === output) { console.error('HTML and image paths must differ.'); process.exit(2) }
const imagePrompt = JSON.stringify(`Create a PNG image of the git-peek graph for the repository at ${result.repo} and provide a link to the image.`).replaceAll('<', '\\u003c')
const fragment = `<div id="git-peek-graph" style="width:100%;color:var(--foreground)">
<style>
#git-peek-graph svg { display:block; width:100%; height:auto; --fg:var(--foreground); --bg:var(--background); --muted:var(--muted-foreground); font-family:system-ui,sans-serif }
#git-peek-graph svg text { dominant-baseline:central; font-size:13px }
#git-peek-graph .t { fill:var(--fg) } #git-peek-graph .b { font-weight:600 } #git-peek-graph .m { fill:var(--muted); font-size:12px }
#git-peek-graph .e { fill:none; stroke-width:2 } #git-peek-graph .d { stroke-dasharray:3 4 } #git-peek-graph .n { stroke-width:2 }
#git-peek-graph .h { fill:transparent } #git-peek-graph .g { rx:4; fill-opacity:.18; stroke-width:.8 } #git-peek-graph .k { rx:4; fill:var(--fg); fill-opacity:.12; stroke:var(--muted); stroke-width:.8 }
</style>
${result.svg}
<button type="button" id="git-peek-image" class="btn btn-secondary">Get image</button>
<span id="git-peek-image-status" role="status"></span>
<script>
(() => {
  const root = document.getElementById('git-peek-graph')
  const svg = root.querySelector('svg')
  const [x, y, naturalWidth, height] = svg.getAttribute('viewBox').split(/\\s+/).map(Number)
  const subjects = [...svg.querySelectorAll('[data-subject]')]
  function fit() {
    const width = Math.min(naturalWidth, root.clientWidth)
    if (!width) return
    svg.setAttribute('viewBox', [x, y, width, height].join(' '))
    for (const node of subjects) {
      const text = node.getAttribute('data-subject')
      const available = Math.max(0, width - Number(node.getAttribute('x')) - 10)
      node.textContent = text
      if (node.getComputedTextLength() <= available) continue
      let low = 0, high = text.length
      while (low < high) {
        const mid = Math.ceil((low + high) / 2)
        node.textContent = text.slice(0, mid) + '…'
        if (node.getComputedTextLength() <= available) low = mid
        else high = mid - 1
      }
      node.textContent = low ? text.slice(0, low) + '…' : ''
    }
  }
  new ResizeObserver(fit).observe(root)
  fit()
  document.getElementById('git-peek-image').addEventListener('click', async () => {
    const status = document.getElementById('git-peek-image-status')
    if (!window.openai || typeof window.openai.sendFollowUpMessage !== 'function') {
      status.textContent = 'Ask Codex to show the graph as an image.'
      return
    }
    try {
      await window.openai.sendFollowUpMessage({ prompt: ${imagePrompt}, title: 'Create graph image' })
    } catch {
      status.textContent = 'Ask Codex to show the graph as an image.'
    }
  })
})()
</script>
</div>\n`
await mkdir(dirname(output), { recursive: true })
if (imagePath) {
  try {
    const { default: sharp } = await import('sharp')
    const style = `<style>svg{font-family:sans-serif}text{dominant-baseline:central;font-size:13px}.t{fill:#1f2328}.b{font-weight:600}.m{fill:#656d76;font-size:12px}.e{fill:none;stroke-width:2}.d{stroke-dasharray:3 4}.n{stroke-width:2}.h{fill:transparent}.g{rx:4;fill-opacity:.18;stroke-width:.8}.k{rx:4;fill:#1f2328;fill-opacity:.12;stroke:#656d76;stroke-width:.8}</style>`
    const svg = result.svg.replace(/(>)/, `$1${style}`).replaceAll('var(--bg)', '#ffffff').replaceAll('var(--fg)', '#1f2328')
    const png = await sharp(Buffer.from(svg), { density: 144 }).flatten({ background: '#ffffff' }).png().toBuffer()
    await mkdir(dirname(imagePath), { recursive: true })
    await writeFile(imagePath, png, { flag: 'wx' })
  } catch (error) {
    console.error(error.code === 'EEXIST' ? `Output already exists: ${imagePath}` : error.code === 'ERR_MODULE_NOT_FOUND' ? 'PNG support is not installed. Run npm ci --omit=dev in the git-peek skill directory.' : `Could not create image: ${error.message}`)
    process.exit(1)
  }
}
try {
  await writeFile(output, fragment, { encoding: 'utf8', flag: 'wx' })
} catch (error) {
  if (imagePath) await unlink(imagePath).catch(() => {})
  console.error(error.code === 'EEXIST' ? `Output already exists: ${output}` : error.message)
  process.exit(1)
}
console.log(JSON.stringify({ path: output, ...(imagePath ? { image: imagePath } : {}), summary: result.summary }))

