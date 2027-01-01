import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

rmSync('dist', { recursive: true, force: true })
cpSync('public', 'dist', { recursive: true })

// Relative paths, so the site also runs from a subfolder. The icon sprite goes into the page,
// because a browser does not load an external <use> inside a sandboxed frame.
for (const file of ['index.html', 'style.css', 'app.js', 'core.js']) {
  const text = readFileSync(`dist/${file}`, 'utf8')
    .replaceAll('/images/icons.svg#', '#')
    .replace(/(["'`(])\/(?=(?:images|fonts|data)\/|(?:style\.css|app\.js)\b)/g, '$1./')
  writeFileSync(`dist/${file}`, text)
}
const sprite = readFileSync('public/images/icons.svg', 'utf8').replace('<svg ', '<svg hidden ')
const page = readFileSync('dist/index.html', 'utf8')
writeFileSync('dist/index.html', page.replace(/<body[^>]*>/, (body) => body + sprite))
