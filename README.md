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
