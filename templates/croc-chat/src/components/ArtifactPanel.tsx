'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Check,
  CodeXml,
  Download,
  Eye,
  FileCode2,
  FileText,
  Maximize2,
  Minimize2,
  Pencil,
  X,
} from 'lucide-react'
import type { Artifact } from '@/lib/reply'
import { CopySource, Markdown } from './Markdown'

type Props = {
  artifact: Artifact
  en?: boolean
  onClose: () => void
  onSave: (value: Artifact) => void
}

const extensions: Record<string, string> = {
  javascript: 'js',
  typescript: 'ts',
  python: 'py',
  ruby: 'rb',
  markdown: 'md',
  html: 'html',
  css: 'css',
  json: 'json',
  jsx: 'jsx',
  tsx: 'tsx',
  js: 'js',
  ts: 'ts',
  sql: 'sql',
  py: 'py',
  java: 'java',
  go: 'go',
  rust: 'rs',
  xml: 'xml',
}

function download(artifact: Artifact) {
  const name =
    artifact.title
      .replace(/[^\p{L}\p{M}\p{N} _.-]/gu, '')
      .trim()
      .slice(0, 100) || 'artifact'
  const ext =
    artifact.type === 'document' ? 'md' : extensions[artifact.language?.toLowerCase() ?? ''] || 'txt'
  const link = document.createElement('a')
  const url = URL.createObjectURL(new Blob([artifact.content], { type: 'text/plain;charset=utf-8' }))
  link.download = name.toLowerCase().endsWith('.' + ext) ? name : name + '.' + ext
  link.href = url
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// Parse in an inert template, keep just static layout and typography, and isolate the
// result in an opaque sandbox with a deny-by-default resource policy.
const tags = new Set(
  (
    'style main section article aside nav header footer div span p h1 h2 h3 h4 h5 h6 a br hr em strong b i ' +
    'u s small time mark ul ol li dl dt dd pre code blockquote figure figcaption table thead tbody tfoot ' +
    'tr th td button label details summary sub sup'
  ).split(' '),
)
const attrs = new Set(['class', 'style', 'id', 'dir', 'lang', 'title', 'colspan', 'rowspan', 'open'])

function staticDocument(source: string) {
  const template = document.createElement('template')
  template.innerHTML = source
  for (const el of template.content.querySelectorAll('*')) {
    if (el.namespaceURI !== 'http://www.w3.org/1999/xhtml' || !tags.has(el.localName)) {
      el.remove()
      continue
    }
    for (const name of el.getAttributeNames()) {
      if (!attrs.has(name)) el.removeAttribute(name)
    }
  }
  const policy = "default-src 'none'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'"
  return (
    '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' +
    policy +
    '"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    template.innerHTML
  )
}

function HtmlPreview({ source, title }: { source: string; title: string }) {
  const [doc, setDoc] = useState('')
  useEffect(() => setDoc(staticDocument(source)), [source])
  return (
    <iframe className="artv-frame" sandbox="" referrerPolicy="no-referrer" title={title} srcDoc={doc} />
  )
}

function Tool({ label, action, children }: { label: string; action: () => void; children: ReactNode }) {
  return (
    <button type="button" className="artv-tool" title={label} aria-label={label} onClick={action}>
      {children}
    </button>
  )
}

export function ArtifactPanel({ artifact, onClose, onSave, en = false }: Props) {
  const [expanded, setExpanded] = useState(false)
  const [source, setSource] = useState(false)
  const [draft, setDraft] = useState<string | null>(null)
  const [compact, setCompact] = useState(false)
  const panel = useRef<HTMLElement>(null)
  const isDocument = artifact.type === 'document'
  const html = !isDocument && artifact.language?.toLowerCase() === 'html'
  const previewable = isDocument || html
  const editing = draft !== null
  const modal = expanded || compact
  const preview = previewable && !source && !editing

  useEffect(() => {
    const query = window.matchMedia('(max-width: 899px)')
    const update = () => setCompact(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (!modal) return
    const previous = document.activeElement
    panel.current?.focus()
    return () => {
      if (previous instanceof HTMLElement) previous.focus()
    }
  }, [modal])

  useEffect(() => {
    const current = panel.current
    function onKey(event: KeyboardEvent) {
      if (!current || event.defaultPrevented || event.isComposing) return
      if (!modal && !current.contains(event.target as Node)) return
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        if (editing) setDraft(null)
        else if (expanded) setExpanded(false)
        else onClose()
      }
      if (!modal || event.key !== 'Tab') return
      const targets = current.querySelectorAll<HTMLElement>('button, textarea, iframe, [tabindex="0"]')
      const first = targets[0],
        last = targets[targets.length - 1]
      if (event.shiftKey && (document.activeElement === first || document.activeElement === current)) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [editing, expanded, modal, onClose])

  function save() {
    if (draft === null || !draft.trim()) return
    onSave({ ...artifact, content: draft })
    setDraft(null)
  }

  return (
    <aside
      ref={panel}
      tabIndex={-1}
      className={'artv-panel' + (expanded ? ' artv-full' : '')}
      aria-label={artifact.title}
      role={modal ? 'dialog' : 'complementary'}
      aria-modal={modal || undefined}
    >
      <div className="artv-header">
        <div className="artv-name">
          {isDocument ? <FileText size={19} /> : <FileCode2 size={19} />}
          <strong title={artifact.title}>{artifact.title}</strong>
        </div>
        <div className="artv-actions">
          {!editing && (
            <>
              <Tool label={en ? 'Edit' : 'แก้ไข'} action={() => setDraft(artifact.content)}>
                <Pencil size={16} />
              </Tool>
              <CopySource text={artifact.content} label={en ? 'Copy artifact' : 'คัดลอกผลงาน'} en={en} />
              <Tool label={en ? 'Download' : 'ดาวน์โหลด'} action={() => download(artifact)}>
                <Download size={17} />
              </Tool>
            </>
          )}
          {(!compact || expanded) && (
            <Tool
              label={expanded ? (en ? 'Restore size' : 'คืนขนาดเดิม') : en ? 'Expand' : 'ขยายเต็มจอ'}
              action={() => setExpanded((v) => !v)}
            >
              {expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </Tool>
          )}
          <Tool label={en ? 'Close artifact' : 'ปิดผลงาน'} action={onClose}>
            <X size={18} />
          </Tool>
        </div>
      </div>

      <div className="artv-toolbar">
        {editing ? (
          <>
            <span>{en ? 'Editing' : 'กำลังแก้ไข'}</span>
            <button type="button" onClick={() => setDraft(null)}>
              {en ? 'Cancel' : 'ยกเลิก'}
            </button>
            <button className="artv-save" type="button" onClick={save} disabled={!draft.trim()}>
              <Check size={15} /> {en ? 'Save' : 'บันทึก'}
            </button>
          </>
        ) : (
          <>
            <span>
              {isDocument ? (en ? 'Document' : 'เอกสาร') : artifact.language || (en ? 'Code' : 'โค้ด')}
            </span>
            {previewable && (
              <div className="artv-switch" role="group" aria-label={en ? 'View artifact' : 'การแสดงผล'}>
                <button type="button" aria-pressed={preview} onClick={() => setSource(false)}>
                  <Eye size={15} /> {en ? 'Preview' : 'ตัวอย่าง'}
                </button>
                <button type="button" aria-pressed={!preview} onClick={() => setSource(true)}>
                  <CodeXml size={15} /> {isDocument ? 'Markdown' : en ? 'Code' : 'โค้ด'}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {editing ? (
        <textarea
          aria-label={en ? 'Artifact source' : 'ต้นฉบับผลงาน'}
          className="artv-editor"
          spellCheck={false}
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault()
              save()
            }
          }}
        />
      ) : preview && html ? (
        <HtmlPreview source={artifact.content} title={artifact.title} />
      ) : preview ? (
        <div className="artv-document" tabIndex={0}>
          <Markdown text={artifact.content} />
        </div>
      ) : (
        <pre tabIndex={0} className="artv-source">
          <code>{artifact.content}</code>
        </pre>
      )}
    </aside>
  )
}
