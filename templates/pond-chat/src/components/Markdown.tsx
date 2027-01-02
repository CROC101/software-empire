'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { Check, Copy } from 'lucide-react'
import './reading.css'

/** Both the artifact and a fenced snippet copy the original source. */
export function CopySource({
  text,
  label = 'Copy code',
  en = true,
}: {
  text: string
  label?: string
  en?: boolean
}) {
  const [status, setStatus] = useState('')
  useEffect(() => {
    if (!status) return
    const timer = window.setTimeout(() => setStatus(''), 2200)
    return () => window.clearTimeout(timer)
  }, [status])

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setStatus(en ? 'Copied' : 'คัดลอกแล้ว')
    } catch {
      setStatus(en ? 'Copy unavailable' : 'คัดลอกไม่ได้')
    }
  }
  return (
    <button
      type="button"
      className="read-copy"
      data-feedback={Boolean(status)}
      onClick={copy}
      aria-label={status || label}
      title={status || label}
    >
      {status === 'Copied' || status === 'คัดลอกแล้ว' ? <Check size={15} /> : <Copy size={15} />}
      <span aria-live="polite">{status || (en ? 'Copy' : 'คัดลอก')}</span>
    </button>
  )
}

function inline(line: string): ReactNode[] {
  // React renders every capture as text, including apparent HTML in the source.
  return line.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/g).map((part, i) => {
    if (i % 2 === 0) return part
    return part.startsWith('`') ? (
      <code key={i}>{part.slice(1, -1)}</code>
    ) : (
      <strong key={i}>{part.slice(2, -2)}</strong>
    )
  })
}

const fence = /^\s*```(.*)$/
const heading = /^(#{1,6})\s+(.+)/
const bullet = /^\s*([-+*]|\d+[.)])\s+(.*)$/
const quote = /^>\s?/
const rule = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/
const cells = (s: string) =>
  s
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((cell) => cell.trim())

function tableStart(lines: string[], i: number) {
  if (!lines[i]?.includes('|') || !lines[i + 1]?.includes('|')) return false
  const alignments = cells(lines[i + 1])
  return (
    cells(lines[i]).length === alignments.length && alignments.every((cell) => /^:?-{3,}:?$/.test(cell))
  )
}

function blocks(text: string) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  const nodes: ReactNode[] = []
  let i = 0
  while (i < lines.length) {
    const at = i
    const line = lines[i++]
    if (!line.trim()) continue
    const language = line.match(fence)
    if (language) {
      const start = i
      // A partially streamed block has no closing delimiter yet.
      while (i < lines.length && !fence.test(lines[i])) i++
      const source = lines.slice(start, i).join('\n')
      if (i < lines.length) i++
      nodes.push(
        <div key={at} className="read-snippet">
          <div className="read-bar">
            <span>{language[1].trim().slice(0, 40) || 'Code'}</span>
            <CopySource text={source} />
          </div>
          <pre tabIndex={0}>
            <code>{source}</code>
          </pre>
        </div>,
      )
      continue
    }
    const title = line.match(heading)
    if (title) {
      const Tag = (['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const)[title[1].length - 1]
      nodes.push(<Tag key={at}>{inline(title[2])}</Tag>)
      continue
    }
    if (rule.test(line)) {
      nodes.push(<hr key={at} />)
      continue
    }
    if (tableStart(lines, at)) {
      const headers = cells(line)
      const alignments = cells(lines[i++]).map((cell) =>
        cell.endsWith(':') ? (cell.startsWith(':') ? 'center' : 'right') : 'left',
      )
      const body: string[][] = []
      while (i < lines.length && lines[i].includes('|')) body.push(cells(lines[i++]))
      nodes.push(
        <div className="read-table" tabIndex={0} key={at}>
          <table>
            <thead>
              <tr>
                {headers.map((value, j) => (
                  <th key={j} scope="col" style={{ textAlign: alignments[j] }}>
                    {inline(value)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {body.map((row, r) => (
                <tr key={r}>
                  {headers.map((_, j) => (
                    <td key={j} style={{ textAlign: alignments[j] }}>
                      {inline(row[j] || '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      )
      continue
    }
    const first = line.match(bullet)
    if (first) {
      const ordered = /^\d/.test(first[1])
      const items = [first[2]]
      while (i < lines.length) {
        const next = lines[i].match(bullet)
        if (!next || /^\d/.test(next[1]) !== ordered) break
        items.push(next[2])
        i++
      }
      const rows = items.map((s, j) => <li key={j}>{inline(s)}</li>)
      nodes.push(
        ordered ? (
          <ol key={at} start={parseInt(first[1], 10) || 1}>
            {rows}
          </ol>
        ) : (
          <ul key={at}>{rows}</ul>
        ),
      )
      continue
    }
    if (quote.test(line)) {
      const paragraph = [line.replace(quote, '')]
      while (i < lines.length && quote.test(lines[i])) paragraph.push(lines[i++].replace(quote, ''))
      nodes.push(<blockquote key={at}>{inline(paragraph.join('\n'))}</blockquote>)
      continue
    }
    while (
      i < lines.length &&
      lines[i].trim() &&
      !tableStart(lines, i) &&
      ![fence, heading, rule, bullet, quote].some((pattern) => pattern.test(lines[i]))
    )
      i++
    nodes.push(<p key={at}>{inline(lines.slice(at, i).join('\n'))}</p>)
  }
  return nodes
}

export function Markdown({ text }: { text: string }) {
  return <div className="read-markdown">{blocks(text)}</div>
}
