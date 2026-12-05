# Git Peek for Codex — Privacy Policy

**Effective date: December 5, 2026.** This policy covers the Git Peek for Codex plugin maintained by fluorine. It does not cover other versions or forks, which may behave differently.

## Information processed and why

When you ask Git Peek to show a repository, it runs local Git commands to identify the repository and read recent commit history and branch information. This includes commit subjects and hashes, parent relationships, relative commit dates, local and remote-tracking branch names, tags, upstream tracking information, and working-tree status. Repository names and paths are also used to locate the repository and describe the result. Commit subjects, branch names, paths, and status can contain personal or confidential information.

Git Peek uses this information to draw the graph and report repository status. It does not need to read file contents, commit bodies, author names, or email addresses to draw the Codex graph. Git Peek does not fetch updates from Git remotes when drawing it; remote-tracking branches reflect the state last fetched by your existing Git workflow.

## Where information goes

The graph renderer runs on the computer where the Codex task runs and writes an HTML graph file there. If you request an image, it also writes a PNG file there. The graph can contain the repository information above, including full commit subjects in graph data and hover text even where the visible label is shortened.

The renderer returns the output path and a short status summary to Codex. If the text-graph fallback is used, the displayed Git history is returned to Codex as text. If you use the widget's Get image button, the follow-up request includes the repository path. When you ask Codex to explain history, additional information may be read and included in the conversation as needed.

The plugin does not itself send repository data to a server operated by its maintainer, and the maintainer does not operate a Git Peek analytics service. Codex or ChatGPT may process, display, sync, or retain conversation content and artifacts according to its own settings and policies; Git Peek cannot control those practices. Consult [OpenAI's privacy policy](https://openai.com/policies/privacy-policy/) and the applicable product settings.

Installing the plugin may contact its distribution provider. If PNG support is missing and you request an image, the skill may run npm to install the locked `sharp` dependency. npm contacts the configured package registry, which may receive standard network and package-request information. Review your npm registry settings and that provider's privacy practices. If you submit a public GitHub issue, its contents are visible according to GitHub's settings and policies.

## Retention and controls

Git Peek creates output files in the location selected for the task and does not automatically delete them. They remain until you or your environment deletes them. The plugin does not maintain its own account database or server-side retention schedule. Codex, package registries, GitHub, backups, and your operating system may retain their own records under their respective policies and settings.

You can choose which repository to inspect, avoid requesting an image, delete generated files using your usual file-management tools, and remove or disable the plugin. Deleting a local file does not necessarily remove conversation content, cached copies, or backups. Avoid inspecting repositories whose metadata you do not want displayed or processed by the connected Codex environment.

## Contact and changes

Questions and requests about Git Peek can be sent through [GitHub Issues](https://github.com/fluorine/git-peek/issues). Issues are public; do not include sensitive information in a public issue. If the maintainer's data practices change, this policy should be updated before the change takes effect.
