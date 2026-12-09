# Coder patch: open paired-server ports through a URL template

This is a small fork of [Orca](https://github.com/stablyai/orca) (MIT) that adds one
behaviour: **opening a port on a paired Orca server can use a gateway URL instead of a
local TCP tunnel.**

Orca's normal port forward asks the _client_ machine to listen on a local port and tunnel
it to the server's `localhost:<port>`. A browser client (Orca's web client, e.g. the one
served inside a Coder workspace) cannot bind a local port, so forwarding always fails there
with _"Couldn't forward port … from … Check the connection and try again."_.

Gateways such as Coder already publish every listening port on its own URL:

```
https://<port>--<agent>--<workspace>--<owner>.<access-domain>/
```

So when a template is configured, Orca simply opens that URL.

## What changed

| File                                                                          | Change                                                                                                                                     |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/renderer/src/lib/workspace-ports/port-url-template.ts`                   | New: reads the template (runtime `window.__ORCA_PORT_URL_TEMPLATE__`, else build-time `VITE_ORCA_PORT_URL_TEMPLATE`) and expands `{port}`. |
| `src/renderer/src/lib/workspace-ports/server-port-forward-open.ts`            | Opens the templated URL for paired-server ports, in both the "open port" and gate checks.                                                  |
| `src/renderer/src/components/right-sidebar/ports/ssh-port-forward-dialog.tsx` | The "Forward a Port" dialog opens the templated URL for runtime-owned forwards instead of requiring the desktop tunnel API.                |
| `src/renderer/src/env.d.ts`                                                   | Declares `VITE_ORCA_PORT_URL_TEMPLATE`.                                                                                                    |

With no template set, behaviour is exactly upstream.

## Build

Requires Node 24+ and pnpm (`packageManager` in `package.json`).

```bash
pnpm install
pnpm build:web          # -> out/web/  (web client: web-index.html + assets)
```

Bake the template in at build time:

```bash
VITE_ORCA_PORT_URL_TEMPLATE='https://{port}--main--my-workspace--me.coder.example/' \
  pnpm build:web
```

Or inject it at runtime (what the Coder template does) by serving this snippet from
`web-index.html`:

```html
<script>
  window.__ORCA_PORT_URL_TEMPLATE__ = 'https://{port}--main--my-workspace--me.coder.example/'
</script>
```

## Package the web client

The Orca package serves its web client from
`/opt/Orca/resources/app.asar.unpacked/out/renderer` (path passed as `--web-client-root`).
Build a tarball that extracts over `out/`:

```bash
tar -czf orca-web-client.tar.gz -C out/web .
```

Then replace `.../out/renderer` with its contents. The Coder template
(`mpmed/coder-orca-template`) does this on every workspace start and re-applies it after
Orca package upgrades.

## Updating

Rebase onto a new upstream release, rebuild, and publish a new release asset. The patch
touches four files and does not depend on internals beyond the two functions above.

# Coder patch: keep terminal focus reporting alive across snapshot replay

Second fork patch. **A live `?1004` program must not lose focus reporting when Orca replays a
snapshot or reattaches.**

## Why

Some TUI clients (Freebuff) gate their whole composer on the terminal's focus-reporting state:
typing is ignored until an `ESC[I` arrives after an `ESC[O`. Orca re-derived snapshots without the
focus mode and then wrote the post-replay reset epilogue (`\x1b[?1004l`) anyway, so after any blur the
client could never be refocused — through clicks, reload, or Reset Terminal.

## What changed

| File                                                                       | Change                                                                                                    |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `src/main/daemon/protocol/terminal-modes.ts`                               | Track `sendFocusMode` so snapshots know whether a program armed DECSET 1004.                          |
| `src/main/daemon/emulation/headless-emulator-modes.ts`                     | Read it from the headless emulator into the snapshot mode record.                                         |
| `src/main/daemon/emulation/terminal-mode-rehydrate-sequences.ts`            | Emit `\x1b[?1004h` in rehydrated input modes when the program armed focus reporting.                     |
| `src/shared/terminal/protocol/input-modes/terminal-focus-reports.ts`       | Name the enable sequence and judge a replay payload by its last toggle.                                 |
| `src/shared/terminal/protocol/input-modes/terminal-mode-reset-profiles.ts` | `preserveLiveFocusReporting`: strip the epilogue disarm for live panes only.                            |
| `src/renderer/.../pty-connection/output/fresh-spawn-follow-reset.ts`        | Preserve `?1004` when the replayed program stayed live.                                                    |
| `src/renderer/.../pty-connection/output-restore/hidden-output-restore-snapshot.ts` | Preserve `?1004` on hidden restores, and re-send the focus-in report after a parsed restore.         |

Cold restores, dead-TUI resets and shell resets still disarm focus reporting.
