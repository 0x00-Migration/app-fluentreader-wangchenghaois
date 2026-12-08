const MAX_FEED_BYTES = 2 * 1024 * 1024
const REDIRECT_CODES = new Set([301, 302, 303, 307, 308])

function isPublicHttpUrl(value: string): URL | null {
  let url: URL
  try { url = new URL(value) } catch { return null }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (!host || host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host === '::1') return null
  const octets = host.split('.').map(Number)
  if (octets.length === 4 && octets.every((part) => Number.isInteger(part) && part >= 0 && part <= 255)) {
    const [a, b] = octets
    if (a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || (a === 198 && (b === 18 || b === 19))) return null
  }
  return url
}

async function fetchFeed(initialUrl: string): Promise<string> {
  let current = initialUrl
  for (let redirect = 0; redirect <= 3; redirect += 1) {
    const url = isPublicHttpUrl(current)
    if (!url) throw new Error('只支持公开的 http / https 订阅地址')
    const response = await fetch(url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(12_000),
      headers: { accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*', 'user-agent': 'FluentReader/1.0' }
    })
    if (REDIRECT_CODES.has(response.status)) {
      const location = response.headers.get('location')
      if (!location || redirect === 3) throw new Error('订阅地址跳转次数过多')
      current = new URL(location, url).href
      continue
    }
    if (!response.ok) throw new Error(`订阅源返回 HTTP ${response.status}`)
    const declaredSize = Number(response.headers.get('content-length') || 0)
    if (declaredSize > MAX_FEED_BYTES) throw new Error('订阅源文件超过 2 MB')
    const reader = response.body?.getReader()
    if (!reader) throw new Error('订阅源没有返回内容')
    const chunks: Uint8Array[] = []
    let size = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > MAX_FEED_BYTES) {
        await reader.cancel()
        throw new Error('订阅源文件超过 2 MB')
      }
      chunks.push(value)
    }
    const bytes = new Uint8Array(size)
    let offset = 0
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength }
    return new TextDecoder().decode(bytes)
  }
  throw new Error('无法读取订阅源')
}

Bun.serve({
  port: 3000,
  async fetch(request) {
    const url = new URL(request.url)
    if (url.pathname === '/api/health') return Response.json({ ok: true, app: 'fluent-reader' })
    if (url.pathname !== '/api/feed' || request.method !== 'GET') return new Response('Not found', { status: 404 })
    const feedUrl = url.searchParams.get('url')
    if (!feedUrl) return Response.json({ error: '缺少订阅地址' }, { status: 400 })
    try {
      const xml = await fetchFeed(feedUrl)
      return Response.json({ xml }, { headers: { 'cache-control': 'no-store' } })
    } catch (error) {
      return Response.json({ error: error instanceof Error ? error.message : '读取订阅源失败' }, { status: 422 })
    }
  }
})
