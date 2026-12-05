# Git Peek for Codex — Terms of Use

**Effective date: December 5, 2026.** These terms describe the Git Peek for Codex plugin maintained by fluorine. The plugin is distributed as open-source software under the [MIT License](https://github.com/fluorine/git-peek/blob/main/LICENSE). The MIT License governs permissions to use, copy, modify, merge, publish, distribute, sublicense, and sell the software and contains its warranty and liability provisions. These terms do not reduce the rights granted by that license.

## What the plugin does

Git Peek reads Git repository metadata to create a local graph of commits, branches, and tags. Its output is a snapshot and may omit history because of the selected limit or the available local repository data. Remote-tracking information reflects the state last fetched by your existing Git workflow. Do not rely on the graph alone for decisions about whether to delete, merge, release, or publish work; verify repository state using Git as appropriate.

The interactive graph may not render in every Codex client. A text fallback is available, and a PNG can be created on request when its optional dependency is installed. The PNG is a static image and does not provide interactive details.

## Your responsibilities

Use the plugin only with repositories and information you are authorized to access and disclose. Git history, generated files, tool output, and chat messages can reveal private information. Choose an appropriate environment and handle generated artifacts accordingly.

The plugin depends on Git, Node.js, Codex or another compatible host, and, for optional PNG output, an npm package. Those products and services are supplied by third parties and may have their own terms and privacy policies. Their availability, behavior, and charges, if any, are determined by those providers.

## Availability, support, and changes

The maintainer may update the plugin or stop distributing it. The software is provided under the MIT License, including its “as is” warranty disclaimer and liability limitation. Nothing here limits rights that cannot be excluded under applicable law.

For support or questions, use [GitHub Issues](https://github.com/fluorine/git-peek/issues). Public issues are visible to others; do not post confidential information. The maintainer may update these terms for future use; the updated version will show its effective date.
