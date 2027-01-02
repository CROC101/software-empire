import { createServer } from 'node:http'
import { stat, access, readFile } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { resolve, sep, extname } from 'node:path'

const root = resolve(import.meta.dirname, 'out')
const port = Number(process.env.PORT || 3297)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}
try {
  await access(resolve(root, 'index.html'))
} catch {
  console.error('Run pnpm build first.')
  process.exit(1)
}

createServer(async (req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end()
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    if (/[:\\]/.test(path)) return res.writeHead(400).end()
    const file = resolve(root, '.' + path, types[extname(path)] ? '' : 'index.html')
    if (!file.startsWith(root + sep)) return res.writeHead(403).end()
    const info = await stat(file)
    if (!info.isFile()) return res.writeHead(404).end()
    res.writeHead(200, {
      'Content-Type': types[extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'Content-Length': info.size,
      'X-Content-Type-Options': 'nosniff',
    })
    if (req.method === 'HEAD') return res.end()
    createReadStream(file)
      .on('error', () => res.destroy())
      .pipe(res)
  } catch {
    const page = await readFile(resolve(root, '404.html')).catch(() => 'Not found')
    res.writeHead(404, { 'Content-Type': types['.html'] }).end(page)
  }
}).listen(port, '127.0.0.1', () => console.log('Feemue  http://127.0.0.1:' + port))
