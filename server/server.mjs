import readline from 'node:readline'
import { peek } from './graph.mjs'
import { UI_URI, UI_HTML } from './ui.mjs'

const SERVER = { name: 'git-peek', version: '0.3.0' }
const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']

const TOOL = {
  name: 'git_peek',
  description:
    'Draw a small branch and commit graph of a Git repository in the chat. Reads Git directly and costs no drawing work. Pass the repository folder, or leave it out for the session folder.',
  inputSchema: {
    type: 'object',
    properties: {
      path: { type: 'string', description: 'Folder inside the repository. Default: the session folder.' },
      limit: { type: 'number', description: 'Number of commits, 3 to 40. Default 10.' },
    },
  },
  annotations: { readOnlyHint: true, openWorldHint: false },
  _meta: { ui: { resourceUri: UI_URI }, 'ui/resourceUri': UI_URI },
}

const RESOURCE = {
  uri: UI_URI,
  name: 'git-peek graph',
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
      return ok(id, { tools: [TOOL] })
    case 'resources/list':
      return ok(id, { resources: [RESOURCE] })
    case 'resources/read':
      if (params?.uri !== UI_URI) return fail(id, -32002, 'Unknown resource')
      return ok(id, { contents: [{ ...RESOURCE, text: UI_HTML }] })
    case 'tools/call': {
      if (params?.name !== TOOL.name) return fail(id, -32602, 'Unknown tool')
      const r = await peek(params.arguments?.path, params.arguments?.limit)
      if (r.error) {
        return ok(id, {
          content: [{ type: 'text', text: r.error }],
          structuredContent: { error: r.error },
          isError: true,
        })
      }
      return ok(id, {
        content: [{ type: 'text', text: r.summary }],
        structuredContent: { svg: r.svg, repo: r.repo, summary: r.summary },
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
