# Language server for C++

`clangd-lsp` of Anthropic's official marketplace brings C++ errors to Claude after an edit and lets it
go to a definition. The `workshop-unreal` bundle installs it; `engine-unreal` alone does not. The user
installs the plugin:

```
/plugin install clangd-lsp@claude-plugins-official
```

- The user also installs the server program, `clangd`. The plugin's README lists the command for each
  system.
- clangd needs a `compile_commands.json`. It looks in every folder above the source file and in the
  `build/` subfolder of each. Without the file it guesses the compile command and reports missing
  includes that are not missing.
- UnrealBuildTool writes that file with its mode `GenerateClangDatabase`. Epic's release notes name
  the mode (5.0) and an option `-OutputDir=` for the folder it writes to (5.1). No page of Epic's
  documentation with the full command was found. Users on Epic's forum report that the file lands in
  the engine folder by default, where clangd does not look for a project outside it.
- The engine's own build decides.

Read on 2026-12-29, not run: no Unreal project was opened with clangd here.
