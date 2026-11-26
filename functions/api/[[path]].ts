/**
 * Cloudflare Pages same-origin API proxy.
 *
 * Set API_ORIGIN in Pages > Settings > Environment variables to the HTTPS
 * hostname served by the Cloudflare Tunnel on the local machine. Keeping the
 * proxy same-origin means the browser continues to call `/api/*` and never
 * learns database, Ollama, or tunnel credentials.
 */
interface Env {
  API_ORIGIN: string
}

export const onRequest: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.API_ORIGIN) {
    return Response.json({ detail: 'The Saathi API origin is not configured.' }, { status: 503 })
  }

  const incoming = new URL(request.url)
  const origin = env.API_ORIGIN.replace(/\/$/, '')
  const target = `${origin}${incoming.pathname}${incoming.search}`
  const headers = new Headers(request.headers)
  headers.delete('host')

  return fetch(target, {
    method: request.method,
    headers,
    body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
    redirect: 'manual',
  })
}
