# git-peek

Draws a small branch and commit graph of the current Git repository inline in the chat. Use it to check the state of the branches while you talk about commits, merges, pushes or releases.

<img width="606" height="403" alt="image" src="https://github.com/user-attachments/assets/da3699b1-f7de-4165-b64d-d84b78b94328" />


## Install

```
/plugin install git-peek --marketplace fluorine/git-peek
```

## Use

Type `/git-peek` to draw the session folder, or `/git-peek <folder>` to draw another repository. Any folder inside a repository works. Claude reads the latest commits and branches with `git log` and draws one graph:

- Branch names are in a column on the left. The checked-out branch has a check mark.
- Tags are in front of the commit message.
- Hover a row to see the hash, the date, the full message and the other branches.

Other skills can call `/git-peek` after they commit, merge or publish.

## Needs

- Git on the PATH.
- Node.js 18 or later, to run the `git_peek` tool. The tool draws the graph in code and costs almost no tokens. Without Node, the skill draws the graph by hand with the chat visual tool, which costs more tokens.

## Codex

A Codex skill is included in `codex/skills/git-peek`. Copy that directory to `~/.codex/skills/git-peek`, then start a new Codex session so the skill is discovered. Ask Codex to use `$git-peek`, optionally naming a repository folder. Git and Node.js 18 or newer must be on PATH.

The skill can generate an HTML graph and a separate PNG link, with a compact text graph as a fallback. Some Codex chats display the visualization marker as literal text. A local PNG link worked in one remote mobile test; other environments may differ. Text mode passes the displayed history through the model. The graph is a snapshot; request another view after changes. Claude's plugin and MCP server remain available as before.

For a direct smoke test from the repository root, run:

```powershell
node codex/skills/git-peek/scripts/git-peek.mjs --path . --output ./git-peek-output.html
```

Choose a new output filename each time; the script does not overwrite existing files.

The renderer reads Git history locally and writes the graph directly to the HTML file. Its standard output contains only the output path and a short repository status, so drawing the graph does not require sending commit history or SVG markup through the model. Asking Codex to interpret history can require additional reads and tokens. Run `node --test codex/test.mjs` to check the Codex renderer against a small branched and merged repository.

### Experimental image link

The Codex renderer can also save a PNG snapshot. When requested, the skill installs its locked optional image dependency if necessary (`npm ci --omit=dev --ignore-scripts` in the installed skill directory). This needs npm, network access, and write access to that directory. To run it directly:

```powershell
node codex/skills/git-peek/scripts/git-peek.mjs --path . --output ./graph.html --image ./graph.png
```

Generate the PNG only when requested, and present a separate link outside the widget. A local PNG link worked in one remote mobile test; use the text graph if it is unavailable. The PNG is static and does not include interactive tooltips.

[Git History Viewer](https://github.com/peekaboo-develop/git-history-viewer) is another local-first Git graph and MCP project. It is a public alpha and runs a local browser viewer; its mobile Codex integration has not been verified.

### Install the Codex plugin

The repository includes a Codex marketplace at `.agents/plugins/marketplace.json` and a skills-only plugin in `codex/`. From a local clone, add it as a marketplace and install it:

```powershell
codex plugin marketplace add .
codex plugin add git-peek-codex@git-peek
```

Restart Codex or start a new session to pick up the plugin. Once this version has been pushed to GitHub, `codex plugin marketplace add fluorine/git-peek` can be used in place of the local path. The Codex and Claude packages share version `0.3.6`; their interfaces and features are not identical. The Codex graph works with Git and Node.js; the optional PNG feature additionally needs the `sharp` dependency, which the skill installs on request with `npm ci --omit=dev --ignore-scripts` in its installed directory. The Get image button requests a follow-up; if the widget cannot be seen, ask Codex to show the graph as an image.

The repo marketplace is separate from the public ChatGPT and Codex Plugins Directory. Public listing requires a submission and review through OpenAI's plugin submission process.
