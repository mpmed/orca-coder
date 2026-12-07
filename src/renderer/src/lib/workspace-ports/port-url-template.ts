/**
 * Optional gateway URL template for a paired server's ports (Coder-style deployments).
 *
 * A browser client cannot bind a local port, so Orca's normal "forward the remote port
 * to localhost" flow is impossible there. When a deployment already exposes every
 * listening port as its own URL (for example Coder's
 * `https://3000--main--<workspace>--<owner>.<wildcard>/`), Orca can simply open that
 * URL instead of tunneling.
 *
 * `{port}` is replaced with the remote port. Unset (default) keeps the normal tunnel.
 *
 * Two ways to set it:
 *   - at runtime: `window.__ORCA_PORT_URL_TEMPLATE__` before the first click, e.g. a
 *     small script injected by the deployment's reverse proxy; or
 *   - at build time: `VITE_ORCA_PORT_URL_TEMPLATE=... pnpm build:web`.
 */
type OrcaPortUrlWindow = Window & { __ORCA_PORT_URL_TEMPLATE__?: string }

export function portUrlTemplate(): string | null {
  const injected =
    typeof window !== 'undefined'
      ? (window as OrcaPortUrlWindow).__ORCA_PORT_URL_TEMPLATE__
      : undefined
  const raw = (injected ?? import.meta.env.VITE_ORCA_PORT_URL_TEMPLATE ?? '').trim()
  return raw ? raw : null
}

export function portUrlFromTemplate(template: string, port: number): string {
  return template.split('{port}').join(String(port))
}
