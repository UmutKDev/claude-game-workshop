# Language server for GDScript

The `gdscript-lsp` plugin of this marketplace brings the GDScript errors and warnings of the Godot
editor to Claude after an edit, and lets it go to a definition. It is linked from
[CDickensonGMaker/gdscript-lsp](https://github.com/CDickensonGMaker/gdscript-lsp) (MIT) at a pinned
commit. The `workshop-godot` bundle installs it; `engine-godot` alone does not. The user installs it with:

```
/plugin install gdscript-lsp@claude-game-workshop
```

- It needs Node 18 or later on PATH, and nothing else.
- Godot has its own language server, and it speaks TCP. Claude Code speaks to a language server over
  standard input and output only. The plugin is the piece between the two, one script without
  dependencies.
- It works while the Godot 4 editor is open on the same project. It never starts Godot.
- It connects to 127.0.0.1:6005. The port stands in Godot under Editor Settings > Network > Language
  Server. For another port or host, set the environment variables `GODOT_LSP_PORT` and
  `GODOT_LSP_HOST` before Claude Code starts.
- A file of a project other than the one the editor has open is not sent, so it gets no diagnostics.
  No diagnostics is not the same as no errors.
- `.gdshader` files are not covered. For C# scripts in a Godot project there is `csharp-lsp` in
  Anthropic's official marketplace, `claude-plugins-official`.

The script was read in full at the pinned commit: it reads project files, writes none and starts no
program. It was not run here. Upstream reports use with Godot 4.7 on Windows only.
