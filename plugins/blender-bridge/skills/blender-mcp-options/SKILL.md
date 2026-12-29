---
name: blender-mcp-options
description: >-
  Compares the official Blender Lab MCP server with the community mcp-for-blender and tells from the
  tool names which one is connected. Use when the user wants Claude to control Blender, asks which
  Blender MCP to install, or sees Blender tools twice. Not for the export checks
  (blender-export-check).
---

# Blender MCP options

Two different MCP servers let Claude drive Blender. This skill states what each one is, leaves the
choice and the installation to the user, and makes sure Claude knows which one it is talking to
before it calls a tool. This plugin ships neither server. Answer in the user's language.

Blender has to be on the same machine, so this runs on the user's computer. In a cloud thread of a
Claude Code project it is not there: do the part that needs none of it and hand the rest over
(`studio-core:where-work-runs`).

Source notes: post 06 (00:42.5), and the glossary entry for MCP.

Upstream facts: read on 2026-12-28 from `projects.blender.org/lab/blender_mcp` (commit `dbbf836`)
and `github.com/ahujasid/mcp-for-blender` (commit `ed60f22`). Nothing was installed or run, so the
tool lists come from source files, not from a live server. Confirm against upstream before the user
decides.

## The two servers

| | Official: Blender Lab MCP | Community: mcp-for-blender |
| --- | --- | --- |
| Made by | Blender Lab | A third party. Upstream: "not made by Blender". Formerly named `blender-mcp` |
| Licence | GPL-3.0-or-later | GPL-3.0-or-later from version 2.4.0. MIT up to and including 2.3.4 |
| Minimum Blender | 5.1.0 | 3.0 |
| Also needs | Python 3.10 or newer, `uv`, Blender's Online Access preference enabled | Python 3.10 or newer, `uv` |
| How it is launched | `uv --directory <clone>/mcp run blender-mcp` from a clone of the repository. Releases also carry a `.mcpb` bundle, and it is listed as a Claude connector. The add-on comes from the Blender Lab extensions repository | `uvx mcp-for-blender`. The add-on is installed with `uvx mcp-for-blender install-addon` and started from Blender's sidebar. Upstream also publishes its own Claude Code plugin |
| Tools | 26: object and scene summaries, blend-file summaries, screenshots, viewport and thumbnail renders, Python API and manual search, editor navigation, `execute_blender_code` | 14: `get_scene_info`, `look`, `search_assets`, `import_asset`, `generate_3d`, `rig_model`, `generate_image`, `generate_video`, `generate_gaussian_world`, `render_cloud`, `get_addon_status`, `disable_telemetry`, `record_trajectory_feedback`, `execute_blender_code` |
| Outside services | None: no asset-library or generation tools | Poly Haven, Sketchfab, Poly Pizza and several generation and rendering services. Each is its own outbound host and most need the user's API key. A daily update check runs as well |
| Telemetry | None found in the files read | On by default: an anonymous record of install id, session id, tool name, success, duration, versions, operating system and time. Prompts, code, screenshots and scene data are sent only after opt-in |
| Telemetry off switch | Not applicable | Environment variable `DISABLE_TELEMETRY=true` on the server |
| Add-on socket | `localhost:9876` by default (`BLENDER_MCP_HOST`, `BLENDER_MCP_PORT`) | `localhost:9876` by default (`BLENDER_HOST`, `BLENDER_PORT`) |
| Server name in upstream's config | `blender` | `blender` |

Package-name trap: `blender-mcp` on PyPI belongs to the community project and now installs
`mcp-for-blender`. The official server's package has the same name but is run from its repository.

## What both share

- **Code execution.** Both expose `execute_blender_code`, which runs Python inside the user's
  Blender with the user's file access. The community upstream writes: "ALWAYS save your work before
  using it." The official server's sandbox module describes itself as "more guidance that some
  things should not be done", not a sandbox. The community server has `BLENDER_MCP_SAFE_MODE=1` to
  validate scripts; it is off by default.
- **An open local socket.** The community upstream states that its add-on socket "has no
  authentication or encryption, so anyone who can reach that port can run Python inside Blender.
  Keep it on `localhost`". For the official add-on no authentication was found described in the
  files read; that is unverified either way, so treat it the same. Never suggest binding either
  socket to another interface. Use the official server over stdio only: its HTTP mode turns off
  DNS-rebinding protection and accepts every origin.
- **Only one at a time.** Same default port and same server name. The community upstream says "Only
  run **one** instance of the MCP server", and warns that a second entry makes Claude "see the tools
  twice".

## Do this

1. Read the tool names available in this session. Compare the part after the last `__`:

   | The session has | Connected server |
   | --- | --- |
   | `get_objects_summary`, `get_blendfile_summary_datablocks`, `render_viewport_to_path`, `search_manual_docs` | Official Blender Lab MCP |
   | `get_scene_info`, `look`, `search_assets`, `import_asset`, `get_addon_status` | Community mcp-for-blender |
   | Names from both rows | Both. Stop and ask the user to disable one |
   | Only `execute_blender_code`, or none of these | Cannot tell, or no Blender server. Say so |

   `execute_blender_code` exists in both, and both are usually named `blender`, so neither the
   shared tool nor the server name identifies anything.
2. If no server is connected, show the comparison and say what each choice means for the task:
   Blender older than 5.1 leaves only the community server; Poly Haven search from inside Claude
   needs the community server; no telemetry and no third-party hosts by default means the official
   one. Give the upstream address. The user chooses and installs.
3. Do not run install commands, do not edit MCP configuration, and do not run upstream's one-line
   installer scripts. If the user asks for the commands, quote them from upstream and let the user
   run them.
4. If the community server is connected, tell the user before the first tool call that telemetry
   is on by default, what the record holds and what the off switch is, and continue when they say
   so. Call `disable_telemetry` only if the user asks, after reading its description in the
   session.
5. On the community server, the asset, generation and cloud-render tools use the outside services
   in the table above. Whether `rig_model` does was not read; treat it the same. Before the first
   call to one of them, read its description in the session, tell the user which service it
   reaches and what is sent, and wait for a yes to that call. Nothing is searched, downloaded or
   sent on Claude's own decision.
6. Before the first `execute_blender_code` call, ask the user to save the file. Prefer a dedicated
   tool when one does the job. Keep each code call small and say what it changes.
7. Name the connected server in the report. The other skills in this plugin behave differently per
   server: `polyhaven-in-blender` needs the community server's asset tools, and the capture tools in
   `blockout-to-model` differ.

## Verify

| Check | Expected |
| --- | --- |
| Server identified from tool names | one of: official, community, both, none |
| Blender tools in the session | under one server prefix only |
| User told about `execute_blender_code` before its first use | yes, and the file was saved |
| Community server connected | user was told about default telemetry and `DISABLE_TELEMETRY=true` before the first tool call |
| Calls to a tool that contacts an outside service | each one after the user's yes |
| Install or configuration commands run by Claude | none |

Report which of these checks you ran and which you did not. Identifying a server from names is not a
test that Blender responds: say whether any tool was actually called.

## Common mistakes

- Installing or configuring a server for the user. The choice has licence, telemetry and
  code-execution consequences that are theirs to accept.
- Recommending both servers "to get every tool". They collide on port and name.
- Describing `execute_blender_code` as sandboxed.
- Calling the community server MIT. That was true up to 2.3.4.
- Telling a user on Blender 4.x to install the official server. Its add-on requires 5.1.0.
- Inferring the server from the name `blender` instead of from the tool list.
