# git-peek

Draws a small branch and commit graph of the current Git repository inline in the chat. Use it to check the state of the branches while you talk about commits, merges, pushes or releases.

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
- The chat visual tool of the Claude desktop app.
