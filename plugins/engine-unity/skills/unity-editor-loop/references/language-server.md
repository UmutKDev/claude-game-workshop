# Language server for C#

`csharp-lsp` of Anthropic's official marketplace brings C# errors to Claude after an edit and lets it
go to a definition. The `workshop-unity` bundle installs it; `engine-unity` alone does not. The user
installs the plugin, and the server program it starts:

```
/plugin install csharp-lsp@claude-plugins-official
```

```bash
dotnet tool install --global csharp-ls
```

- `csharp-ls` needs the .NET 11 SDK or later, by its own README. The README of `csharp-lsp` still
  names .NET 6. The SDK is for the server; it does not change the Unity project.
- The plugin starts `csharp-ls` without a subcommand. The server's README calls that form deprecated
  and says it will stop working in a future release. If the server stops starting after an update of
  `csharp-ls`, look there first.
- The server reads the `.sln` and `.csproj` files that Unity generates. If they are missing or old,
  the user chooses an external script editor under Preferences > External Tools and presses
  Regenerate project files.
- Unity's own compiler decides. A diagnostic that the Unity console does not repeat is a hint.

Read on 2026-12-29, not run: no Unity project was opened with the server here.
