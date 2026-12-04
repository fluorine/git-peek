import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { resolve } from 'node:path'

const run = promisify(execFile)

async function git(cwd, args) {
  try {
    const { stdout } = await run(
      'git',
      ['-C', cwd, '-c', 'color.ui=never', '-c', 'core.quotepath=off', ...args],
      { maxBuffer: 32 * 1024 * 1024, windowsHide: true },
    )
    return stdout
  } catch {
    return null
  }
}

const COLORS = ['#1D9E75', '#7F77DD', '#BA7517', '#D4537E', '#378ADD', '#639922']
const RH = 36
const TOP = 14
const LANE0 = 180
const LW = 28
const MSG_X = 262
const W = 680
const MAX_CHARS = 52

const ENT = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
const esc = s => String(s).replace(/[&<>"]/g, c => ENT[c])
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s)

function layout(cs) {
  let lanes = []
  const free = () => {
    let i = lanes.indexOf(null)
    if (i < 0) {
      i = lanes.length
      lanes.push(null)
    }
    return i
  }
  return cs.map(c => {
    const before = [...lanes]
    let lane = lanes.indexOf(c.h)
    if (lane < 0) lane = free()
    lanes = lanes.map(x => (x === c.h ? null : x))
    const parents = c.p.map((p, i) => {
      let pl = lanes.indexOf(p)
      if (pl < 0) {
        pl = i === 0 && lanes[lane] === null ? lane : free()
        lanes[pl] = p
      }
      return pl
    })
    return { lane, before, parents }
  })
}

function parseRefs(d, locals) {
  const out = { head: '', locals: [], tags: [], remotes: [] }
  for (const r of d.split(', ').filter(Boolean)) {
    if (r === 'HEAD') continue
    if (r.startsWith('HEAD -> ')) {
      out.head = r.slice(8)
      out.locals.push(out.head)
    } else if (r.startsWith('tag: ')) out.tags.push(r.slice(5))
    else if (locals.has(r)) out.locals.push(r)
    else if (!r.endsWith('/HEAD')) out.remotes.push(r)
  }
  return out
}

function draw(cs, locals, tracking) {
  const rows = layout(cs)
  const inList = new Set(cs.map(c => c.h))
  const x = l => LANE0 + l * LW
  const color = l => COLORS[l % COLORS.length]
  let edges = ''
  let nodes = ''
  let body = ''
  let badges = ''
  const runs = new Map()

  const flush = l => {
    const r = runs.get(l)
    if (!r) return
    runs.delete(l)
    if (r.y1 > r.y0) {
      edges += `<path class="e${r.dash ? ' d' : ''}" stroke="${color(l)}" d="M${x(l)} ${r.y0}V${r.y1}"/>`
    }
  }
  const extend = (l, y0, y1, dash) => {
    const r = runs.get(l)
    if (r && r.y1 === y0 && r.dash === dash) r.y1 = y1
    else {
      flush(l)
      runs.set(l, { y0, y1, dash })
    }
  }
  const curve = (x1, y1, x2, y2, c, dash) => {
    const m = (y1 + y2) / 2
    edges += `<path class="e${dash ? ' d' : ''}" stroke="${c}" d="M${x1} ${y1}C${x1} ${m} ${x2} ${m} ${x2} ${y2}"/>`
  }

  cs.forEach((c, i) => {
    const r = rows[i]
    const y0 = TOP + i * RH
    const yc = y0 + RH / 2
    const y1 = y0 + RH
    r.before.forEach((h, l) => {
      if (h === null) return
      const dash = !inList.has(h)
      if (h === c.h) {
        if (l === r.lane) {
          extend(l, y0, yc, false)
          flush(l)
        } else {
          flush(l)
          curve(x(l), y0, x(r.lane), yc, color(l), false)
        }
      } else extend(l, y0, y1, dash)
    })
    r.parents.forEach((pl, k) => {
      const dash = !inList.has(c.p[k])
      if (pl === r.lane) extend(pl, yc, y1, dash)
      else curve(x(r.lane), yc, x(pl), y1, color(pl), dash)
    })

    const refs = parseRefs(c.d, locals)
    const isMerge = c.p.length > 1
    const isHead = refs.head !== ''
    const lc = color(r.lane)
    nodes += `<circle class="n" cx="${x(r.lane)}" cy="${yc}" r="${isHead ? 8 : isMerge ? 6 : 5}" fill="${isMerge ? 'var(--bg)' : lc}" stroke="${isHead ? 'var(--fg)' : lc}"/>`

    if (refs.locals.length) {
      const name = refs.locals[0]
      const label = (name === refs.head ? '✓ ' : '') + cut(name, 22)
      const w = Math.round(label.length * 7 + 16)
      const extra = refs.locals.length > 1 ? ` +${refs.locals.length - 1}` : ''
      const where = refs.locals
        .map(n => {
          const t = tracking.get(n)
          return `${n} (${t ? (t.gone ? 'remote branch is gone' : 'local and ' + t.upstream) : 'local only'}${n === refs.head ? ', checked out' : ''})`
        })
        .join('\n')
      badges += `<g><title>${esc(where)}</title><rect class="g" x="16" y="${yc - 10}" width="${w}" height="20" fill="${lc}" stroke="${lc}"/><text class="t${isHead ? ' b' : ''}" x="${16 + w / 2}" y="${yc}" text-anchor="middle">${esc(label)}</text>${extra ? `<text class="m" x="${16 + w + 6}" y="${yc}">${esc(extra)}</text>` : ''}</g>`
    }
    let tx = MSG_X
    let tag = ''
    if (refs.tags.length) {
      const label = 'tag ' + cut(refs.tags[0], 16) + (refs.tags.length > 1 ? ` +${refs.tags.length - 1}` : '')
      const w = Math.round(label.length * 7 + 14)
      tag = `<rect class="k" x="${tx}" y="${yc - 10}" width="${w}" height="20"/><text class="m" x="${tx + w / 2}" y="${yc}" text-anchor="middle">${esc(label)}</text>`
      tx += w + 8
    }
    const room = Math.max(8, Math.floor((W - tx - 8) / 7.4))
    const tip = [c.s, `${c.sh} · ${c.ar}`, [...refs.locals, ...refs.tags.map(t => 'tag ' + t), ...refs.remotes].join(', ')]
      .filter(Boolean)
      .join('\n')
    body += `<g><title>${esc(tip)}</title><rect class="h" x="${MSG_X - 12}" y="${y0}" width="${W - MSG_X + 12}" height="${RH}"/>${tag}<text class="t${isHead ? ' b' : ''}" x="${tx}" y="${yc}">${esc(cut(c.s, Math.min(MAX_CHARS, room)))}</text></g>`
  })
  for (const l of [...runs.keys()]) flush(l)
  const H = TOP + cs.length * RH + 6
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Git graph">${edges}${nodes}${body}${badges}</svg>`
}

export async function peek(path, limit = 10) {
  const dir = resolve(path || process.cwd())
  const root = (await git(dir, ['rev-parse', '--show-toplevel']))?.trim()
  if (!root) return { error: `Not a Git repository: ${dir}` }
  const n = Math.max(3, Math.min(Number(limit) || 10, 40))
  const [log, status, refs] = await Promise.all([
    git(root, ['log', '--all', '--topo-order', `-${n}`, '--pretty=format:%H%x1f%P%x1f%h%x1f%s%x1f%ar%x1f%D']),
    git(root, ['status', '-sb', '--porcelain=v1']),
    git(root, ['for-each-ref', '--format=%(refname:short)%1f%(upstream:short)%1f%(upstream:track)', 'refs/heads']),
  ])
  if (!log || !log.trim()) return { error: `No commits in ${root}` }
  const cs = log.split('\n').filter(Boolean).map(line => {
    const [h, p, sh, s, ar, d] = line.split('\x1f')
    return { h, p: p ? p.split(' ') : [], sh, s, ar, d: d || '' }
  })
  const locals = new Set()
  const tracking = new Map()
  for (const line of (refs || '').split('\n').filter(Boolean)) {
    const [name, upstream, track] = line.split('\x1f')
    locals.add(name)
    tracking.set(name, { upstream, gone: /gone/.test(track || '') })
  }
  const lines = status.split('\n').filter(Boolean)
  const branch = lines[0]?.replace(/^## /, '') ?? ''
  const dirty = lines.length - 1
  const repoName = root.split(/[\\/]/).pop()
  const summary = `${repoName}: ${branch}${dirty > 0 ? `, ${dirty} uncommitted change${dirty > 1 ? 's' : ''}` : ', clean'}.`
  return { svg: draw(cs, locals, tracking), repo: root, summary }
}
