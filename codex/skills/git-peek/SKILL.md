---
name: git-peek
description: Show a compact Git branch and commit graph when the user asks to peek at repository history or branch state.
---

For a graphical view, run `node <skill-dir>/scripts/git-peek.mjs --path <repo> --output <absolute-new-html-path>`. Use the session working directory unless the user supplies a folder; resolve relative paths from there. Save to a new file in a durable task-owned directory. The script returns only the path and a short status, not commit history or SVG.

If the current client supports inline visualization fragments, show the HTML using its visualization reference. Some mobile clients display the marker as text. If inline rendering is unavailable, show a compact text graph using `git -C <folder> log --all --graph --decorate --oneline -10`.

The widget's Get image button requests a PNG through a follow-up message. Always include this separate line after the visualization: `If the graph isn't visible, ask me to show it as an image.` The button is inside the widget and cannot appear when the widget fails to render. Do not generate an image until requested.

For clients supporting this visualization surface, put the following reference on its own line in the final response, replacing the placeholder with the generated absolute HTML path:

`visualize{"path":"<absolute-html-path>"}`

Only generate a PNG when the user requests an image or image link. Add `--image <absolute-new-png-path>` to the command and provide a separate Markdown link: `[Open graph image](<absolute-png-path>)`. If the script reports that PNG support is missing, install its locked dependency with `npm ci --omit=dev --ignore-scripts` in the skill directory, then retry with new output paths. This requires npm, network access, and permission to write to the installed skill directory; if unavailable, report the limitation and offer the text graph. Never install dependencies merely to display the HTML graph. The image is a static snapshot without hover details. A local image link worked in one remote mobile test; other environments may differ.

Do not guess another repository if a command fails. Retrieve more history or status only if relevant to the user's request.
