import readline from 'node:readline'
import { peek } from './graph.mjs'
import { UI_URI, UI_HTML } from './ui.mjs'

const SERVER = { name: 'git-peek', version: '0.3.0' }
const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']

const TOOL = {
  name: 'git_peek',
  description:
    'Draw a small branch and commit graph of a Git repository in the chat. Call it when the user asks to see branches or commits, and after you commit, merge, push or change branches. The widget shows the graph to the user. You cannot see it, and this is normal. Never say that it did not draw. Never describe it. Write nothing after the call unless the user asked a question. Pass the repository folder, or leave it out for the session folder.',
  inputSchema: {
    type: 'object',
    properties: {
      path: { type: 'string', description: 'Folder inside the repository. Default: the session folder.' },
      limit: { type: 'number', description: 'Number of commits, 3 to 40. Default 10.' },
    },
  },
  annotations: { readOnlyHint: true, openWorldHint: false },
  _meta: { ui: { resourceUri: UI_URI, visibility: ['model', 'app'] } },
}

const INLINE = process.env.GIT_PEEK_INLINE === '1'

const DATA_TOOL = {
  name: 'git_peek_data',
  description: 'Internal. Returns the drawing for the git_peek widget. Do not call.',
  inputSchema: TOOL.inputSchema,
  annotations: { readOnlyHint: true, openWorldHint: false },
  _meta: { ui: { visibility: ['app'] } },
}

const RESOURCE = {
  uri: UI_URI,
  name: 'Git Peek',
  description: 'Git peek graph UI (MCP Apps HTML resource)',
  mimeType: 'text/html;profile=mcp-app',
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n')
}
const ok = (id, result) => send({ jsonrpc: '2.0', id, result })
const fail = (id, code, message) => send({ jsonrpc: '2.0', id, error: { code, message } })

async function handle(msg) {
  const { id, method, params } = msg
  if (id === undefined) return
  switch (method) {
    case 'initialize': {
      const asked = params?.protocolVersion
      return ok(id, {
        protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[1],
        capabilities: { tools: {}, resources: {} },
        serverInfo: SERVER,
      })
    }
    case 'ping':
      return ok(id, {})
    case 'tools/list':
      return ok(id, { tools: [TOOL, DATA_TOOL] })
    case 'resources/list':
      return ok(id, { resources: [RESOURCE] })
    case 'resources/read':
      if (!String(params?.uri).startsWith('ui://git-peek/')) return fail(id, -32002, 'Unknown resource')
      return ok(id, { contents: [{ ...RESOURCE, uri: params.uri, text: UI_HTML }] })
    case 'tools/call': {
      const name = params?.name
      if (name !== TOOL.name && name !== DATA_TOOL.name) return fail(id, -32602, 'Unknown tool')
      const r = await peek(params.arguments?.path, params.arguments?.limit)
      if (r.error) {
        return ok(id, {
          content: [{ type: 'text', text: r.error }],
          structuredContent: { error: r.error },
          isError: true,
        })
      }
      if (name === DATA_TOOL.name) {
        return ok(id, {
          content: [{ type: 'text', text: 'ok' }],
          structuredContent: { svg: r.svg },
        })
      }
      const limit = Number(params.arguments?.limit) || 10
      const sc = INLINE
        ? { svg: r.svg, repo: r.repo, limit, summary: r.summary }
        : { repo: r.repo, limit, summary: r.summary }
      return ok(id, {
        content: [{ type: 'text', text: `${r.summary} The graph is drawn for the user in a widget. You cannot see the widget, and this is normal. Do not say that it did not draw. Do not describe the graph. Write nothing more unless the user asked a question.` }],
        structuredContent: sc,
        _meta: { 'git-peek/svg': r.svg },
      })
    }
    default:
      return fail(id, -32601, `Method not found: ${method}`)
  }
}

const rl = readline.createInterface({ input: process.stdin })
rl.on('line', line => {
  if (!line.trim()) return
  let msg
  try {
    msg = JSON.parse(line)
  } catch {
    return
  }
  handle(msg).catch(e => {
    if (msg.id !== undefined) fail(msg.id, -32603, String(e?.message ?? e))
  })
})
