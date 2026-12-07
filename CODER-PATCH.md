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

A complete deployment/architecture/troubleshooting guide lives in the Coder
template repository: [`PORT-FORWARDING.md`](https://github.com/mpmed/coder-orca-template/blob/master/PORT-FORWARDING.md).

## Updating

Rebase onto a new upstream release, rebuild, and publish a new release asset. The patch
touches four files and does not depend on internals beyond the two functions above.
