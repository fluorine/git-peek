import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const script = resolve('codex/skills/git-peek/scripts/git-peek.mjs')
const run = (cwd, ...args) => execFileSync('git', args, { cwd, stdio: 'pipe', encoding: 'utf8' }).trim()

test('renders a branched history without returning commits in stdout', () => {
  const dir = mkdtempSync(join(tmpdir(), 'git-peek-test-'))
  try {
    run(dir, 'init')
    run(dir, 'checkout', '-b', 'main')
    run(dir, 'config', 'user.name', 'Test')
    run(dir, 'config', 'user.email', 'test@example.invalid')
    run(dir, 'commit', '--allow-empty', '-m', 'base commit')
    run(dir, 'checkout', '-b', 'feature')
    run(dir, 'commit', '--allow-empty', '-m', 'feature secret subject')
    run(dir, 'checkout', 'main')
    run(dir, 'commit', '--allow-empty', '-m', 'main commit')
    run(dir, 'merge', '--no-ff', 'feature', '-m', 'merge feature')
    run(dir, 'tag', 'v1')
    const output = join(dir, 'graph.html')
    const image = join(dir, 'graph.png')
    const result = spawnSync(process.execPath, [script, '--path', dir, '--output', output, '--image', image], { encoding: 'utf8' })
    assert.equal(result.status, 0, result.stderr)
    const data = JSON.parse(result.stdout)
    assert.equal(data.path, output)
    assert.equal(data.image, image)
    assert.deepEqual([...readFileSync(image).subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10])
    assert.match(data.summary, /main/)
    assert.ok(result.stdout.length < 1000)
    assert.doesNotMatch(result.stdout, /feature secret subject/)
    const graph = readFileSync(output, 'utf8')
    assert.match(graph, /feature secret subject/)
    assert.match(graph, /merge feature/)
    assert.match(graph, /tag v1/)
    assert.match(graph, /<svg/)
    const width = Number(graph.match(/viewBox="0 0 (\d+) \d+"/)[1])
    assert.ok(width < 680, `short labels should not reserve 680 pixels: ${width}`)
    const duplicate = spawnSync(process.execPath, [script, '--path', dir, '--output', output], { encoding: 'utf8' })
    assert.equal(duplicate.status, 1)
    assert.match(duplicate.stderr, /Output already exists/)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('reports an invalid repository without producing a graph', () => {
  const dir = mkdtempSync(join(tmpdir(), 'git-peek-test-'))
  try {
    const result = spawnSync(process.execPath, [script, '--path', dir, '--output', join(dir, 'graph.html')], { encoding: 'utf8' })
    assert.equal(result.status, 1)
    assert.match(result.stderr, /Not a Git repository/)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

