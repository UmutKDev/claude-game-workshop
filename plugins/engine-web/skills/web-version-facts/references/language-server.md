# Language server for TypeScript and JavaScript

`typescript-lsp` of Anthropic's official marketplace brings TypeScript and JavaScript errors to Claude
after an edit and lets it go to a definition. The `workshop-web` and `game-workshop-full` bundles
install it; `engine-web` alone does not. The user installs the plugin, and the server program it
starts:

```
/plugin install typescript-lsp@claude-plugins-official
```

```bash
npm install -g typescript-language-server typescript@6
```

- Keep the `@6`. The server drives `tsserver` of the TypeScript package, and its README asks for
  TypeScript 6. Without the number npm installs TypeScript 7, the native rewrite, which has no
  `tsserver` (7.1.2 on 2026-12-29). The README of `typescript-lsp` still gives the command without it.
- Version 6 of the server needs Node 22.22.2 or later.
- Plain `.js` files, the slice template included, get type errors only when the file starts with
  `// @ts-check` or the project sets `checkJs`.
- The `three` package holds no type files; they are in `@types/three`. An API name is checked against
  the revision of that package, so it must match the project's `three`.
- In a project of `.js` files alone, `tsserver` can fetch missing type packages from npm by itself,
  `@types/three` among them, and that may be another revision than the project's.
- Claude Code leaves git-ignored files out of the answer to "go to definition" (upstream issue
  [96262](https://github.com/anthropics/claude-code/issues/96262)). For a name from `node_modules` it
  therefore says that no definition was found, which proves nothing about the name.

Run once on 2026-12-29 in a session of the Claude desktop app on macOS, with server 6.1.0 and
TypeScript 6.0.3: three type errors in a `.ts` file reached Claude by themselves, a few tool calls
after the edit, and go to definition, hover and the symbol list answered correctly. Started outside
Claude, the server reported errors in a `.js` file with `// @ts-check` and none in one without it.
Claude Code does not open files in its own scratch folders with a language server. The points on
`three`, on type packages from npm and on `node_modules` were read, not tried.
