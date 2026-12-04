---
name: git-peek
description: Draw a small branch and commit graph of a Git repository inline in the chat. Use it after commits, merges, pushes, branch changes or publishes, when the user opens or names a repository, when the user talks about the state of branches or commits, and when the user types /git-peek. It takes an optional folder path.
argument-hint: "[folder of the repository]"
---

# Git peek

Draw one inline graph of the repository. Do not add buttons.

## 0. Use the tool when it exists

The plugin has an MCP tool named `git_peek`. It reads Git and draws the graph in code, so it costs almost no tokens. Use it first:

1. If the tool is not loaded, call `ToolSearch` with the query `git_peek`.
2. Call `git_peek` with `path` set to the folder in the arguments. Leave `path` out for the session folder. Set `limit` only when the user asks for more commits.
3. The widget shows the graph to the user. You cannot see it, and the tool result holds only a status line. This is normal. Never say that the graph did not draw. Write nothing after the tool call, unless the user also asked a question in the same message. Then answer only that question. Never repeat or describe the graph.
4. If the tool is missing or fails because Node is not installed, do sections 1 to 3 below by hand. If the tool says the folder is not a Git repository, tell the user and stop.

Usage: `/git-peek` draws the session folder. `/git-peek C:\Repository\nm-valueset-api` draws that folder. Any folder inside a repository works.

## 1. Read the repository

1. Use the folder in the arguments. If it is a relative path, resolve it from the session folder. If there is no argument, use the session folder.
2. Run `git -C <path> rev-parse --show-toplevel`. If it fails, tell the user that the folder is not a Git repository. Stop. If the folder does not exist, say so. Do not guess another folder.
3. Run these commands in parallel:
   - `git -C <root> status -sb`
   - `git -C <root> log --all --topo-order -10 --pretty=format:'%h|%p|%s|%ar|%D'`
   - `git -C <root> for-each-ref --format='%(refname:short) %(upstream:track)' refs/heads`

`%D` gives the branch and tag names of each commit. A branch with `[gone]` has no remote branch.

## 2. Draw it

Load `mcp__visualize__read_me` with `modules: ["diagram"]` once per session. Do not mention this call. Then call `mcp__visualize__show_widget` with one `<svg>` and no HTML around it.

### Lanes

Keep a list of lanes. Each lane holds the hash it waits for. For each commit, from newest to oldest:

1. Put the commit in the lane that waits for its hash. If no lane waits, use the first free lane.
2. Free every lane that waited for this hash.
3. Give the first parent to the same lane. Give each other parent the lane that already waits for it, or the first free lane.

Lane `l` has x = `180 + 28 * l`. Row `i` has y = `40 + 36 * i`. Lane colors: `#1D9E75`, `#7F77DD`, `#BA7517`, `#D4537E`, `#378ADD`.

### Shapes

- Line from a commit to a parent: `<path d="M x1 y1 C x1 ym x2 ym x2 y2" stroke="<lane color>" stroke-width="2" fill="none"/>` with `ym` the middle of y1 and y2. When the parent is more than one row down, draw the line straight in the lane and curve it over the last one or two rows.
- A line that leaves the last row: add a short dashed line below the last commit.
- Commit node: `<circle r="5">` filled with the lane color.
- Merge commit (two parents): `r="6"`, `fill="var(--surface-1)"`, stroke in the lane color.
- HEAD commit: `r="8"` and `stroke="var(--text-primary)"`.

### Text

- Left column, x = 16: one badge for each local branch that points at a commit. Use `<g class="c-teal">` with a `<rect rx="4" height="18" stroke-width="0.5">` and a `ts` text. The width is `6.6 * characters + 16`. The checked-out branch uses class `th` and starts with `✓ `. Use the classes `c-teal`, `c-purple`, `c-amber`, `c-pink`, `c-blue` in the order of the lanes.
- Message column, x = 262: the commit subject, class `t`. HEAD subject uses class `th`. Put a `c-gray` badge `tag <name>` before the subject of a tagged commit and move the subject right by the badge width plus 8.
- Keep the subject word for word, with its brackets and backticks. If it is longer than 50 characters, cut it and end it with `…`.
- Do not show hashes or dates on the row. Put them in the tooltip.
- Tooltip: wrap each row in `<g>` with `<title>` and a transparent `<rect x="250" width="430" height="32" fill="transparent"/>`. The title has the full subject, then `hash · date`, then the branch and tag names. Use `&#10;` for a new line. Give each branch badge a `<title>` that says where the branch exists. Say "remote branch is gone" for `[gone]`.

### Size

`viewBox="0 0 680 H"` with H = `40 + 36 * (rows - 1) + 42`. Add `role="img"`, a `<title>` and a `<desc>`.

## 3. Answer

After the widget, write one sentence. Say the current branch and the main fact from `status -sb`: ahead, behind, or uncommitted changes. Do not repeat the graph in text.

## Notes

- Draw again after each new commit, merge or push, if the user still talks about the state of the branches.
- Do not draw when nothing changed since the last graph.
