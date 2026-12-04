import { createHash } from 'node:crypto'

export const UI_HTML = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="color-scheme" content="light dark">
<style>
  :root { --fg:#1f2328; --bg:#ffffff; --muted:#656d76; }
  :root[data-theme="dark"] { --fg:#e6edf3; --bg:#161b22; --muted:#9198a1; }
  @media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --fg:#e6edf3; --bg:#161b22; --muted:#9198a1; } }
  html, body { margin:0; padding:0; overflow:hidden; background:transparent; color:var(--fg); font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
  svg { display:block; }
  #app { padding: 4px 0; }
  svg text { dominant-baseline: central; font-size: 13px; }
  .t { fill: var(--fg); }
  .t.b { font-weight: 600; }
  .m { fill: var(--muted); font-size: 12px; }
  .e { fill: none; stroke-width: 2; }
  .d { stroke-dasharray: 3 4; }
  .n { stroke-width: 2; }
  .h { fill: transparent; }
  .g { rx: 4; fill-opacity: 0.18; stroke-width: 0.8; }
  .k { rx: 4; fill: var(--fg); fill-opacity: 0.12; stroke: var(--muted); stroke-width: 0.8; }
  #err { color: var(--muted); font-size: 13px; padding: 8px 0; }
</style>
</head>
<body>
<div id="app"><div id="err">Loading the graph…</div></div>
<script>
(function () {
  var nextId = 0;
  var pending = {};
  function send(msg) { window.parent.postMessage(msg, '*'); }
  function request(method, params, ms) {
    return new Promise(function (resolve) {
      var id = ++nextId;
      var timer = ms ? setTimeout(function () {
        delete pending[id];
        resolve({ timeout: true });
      }, ms) : null;
      pending[id] = function (r, err) {
        if (timer) clearTimeout(timer);
        resolve(err ? { rpcError: err } : r);
      };
      send({ jsonrpc: '2.0', id: id, method: method, params: params });
    });
  }
  function show(html) {
    document.getElementById('app').innerHTML = html;
    resize();
    setTimeout(resize, 50);
  }
  function note(text) {
    show('<div id="err"></div>');
    document.getElementById('err').textContent = text;
    resize();
  }
  function theme(ctx) {
    var t = ctx && ctx.theme;
    if (t === 'dark' || t === 'light') document.documentElement.setAttribute('data-theme', t);
  }
  function resize() {
    var h = Math.ceil(document.getElementById('app').getBoundingClientRect().height) + 12;
    send({ jsonrpc: '2.0', method: 'ui/notifications/size-changed', params: { height: h } });
  }
  function render(p) {
    var data = p && p.structuredContent;
    var meta = p && p._meta;
    if (data && data.svg) {
      show(data.svg);
    } else if (meta && meta['git-peek/svg']) {
      show(meta['git-peek/svg']);
    } else if (data && data.error) {
      note(data.error);
    } else if (data && data.repo) {
      request('tools/call', { name: 'git_peek_data', arguments: { path: data.repo, limit: data.limit } }, 8000).then(function (r) {
        var sc = r && r.structuredContent;
        if (sc && sc.svg) show(sc.svg);
        else if (sc && sc.error) note(sc.error);
        else note('This app did not let the widget load the graph (' + (r && r.timeout ? 'no answer' : 'refused') + '). Set GIT_PEEK_INLINE=1 for the git-peek server.');
      });
    } else {
      note('No graph data received.');
    }
  }
  window.addEventListener('message', function (e) {
    var m = e.data;
    if (!m || m.jsonrpc !== '2.0') return;
    if (m.id !== undefined && pending[m.id]) {
      var done = pending[m.id];
      delete pending[m.id];
      done(m.result, m.error);
      return;
    }
    if (m.method === 'ui/notifications/tool-result') render(m.params);
    else if (m.method === 'ui/notifications/host-context-changed') theme(m.params);
    else if (m.id !== undefined && m.method) send({ jsonrpc: '2.0', id: m.id, result: {} });
  });
  request('ui/initialize', {
    protocolVersion: '2026-01-26',
    appInfo: { name: 'git-peek', version: '0.3.0' },
    appCapabilities: {}
  }).then(function (r) {
    theme(r && r.hostContext);
    send({ jsonrpc: '2.0', method: 'ui/notifications/initialized' });
  });
})();
</script>
</body>
</html>`

export const UI_URI = `ui://git-peek/app/git-graph-${createHash("sha1").update(UI_HTML).digest("hex").slice(0, 8)}`
