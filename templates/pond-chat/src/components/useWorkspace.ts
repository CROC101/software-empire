import { useEffect, useRef, useState } from 'react'
import { reply, type Artifact } from '@/lib/reply'
import {
  chatFile,
  efforts,
  download,
  hashFromRoute,
  key,
  routeFromHash,
  startData,
  titleOf,
  uid,
  unpack,
  withoutProject,
  type Chat,
  type Data,
  type FileItem,
  type Message,
  type Modal,
  type Project,
  type Settings,
  type View,
} from '@/lib/workspace'

type Run = { chatId: string; messageId: string; full: Message; offset: number }
export function useWorkspace() {
  const [data, setData] = useState<Data>(startData)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(false)
  const [view, setView] = useState<View>('home')
  const [active, setActive] = useState('')
  const [projectId, setProjectId] = useState('')
  const [target, setTarget] = useState('')
  const [modal, setModal] = useState<Modal>(null)
  const [temp, setTemp] = useState(false)
  const [mobile, setMobile] = useState(false)
  const [tool, setTool] = useState<'' | 'code' | 'research' | 'canvas' | 'web'>('')
  const [draft, setDraft] = useState('')
  const [files, setFiles] = useState<FileItem[]>([])
  const [generating, setGenerating] = useState(false)
  const [artifactId, setArtifactId] = useState('')
  const [notice, setNotice] = useState('')
  const [tempChat, setTempChat] = useState<Chat | null>(null)
  const [attachment, setAttachment] = useState<FileItem | null>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const pick = useRef<HTMLInputElement>(null)
  const run = useRef<Run | null>(null)
  const scroll = useRef<HTMLDivElement>(null)
  const follow = useRef(true)
  const timer = useRef(0)
  const fileBatch = useRef(0)
  const settings = data.settings,
    en = settings.en
  const tr = (th: string, english: string) => (en ? english : th)
  const chat = temp ? tempChat : data.chats.find((c) => c.id === active)
  const project = data.projects.find((p) => p.id === projectId)
  const item = data.chats.find((c) => c.id === target)
  const artifact = chat?.messages.find((m) => m.id === artifactId)?.artifact
  function notify(s: string) {
    setNotice(s)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setNotice(''), 2900)
  }
  function prefs(patch: Partial<Settings>) {
    setData((d) => ({ ...d, settings: { ...d.settings, ...patch } }))
  }
  function open(m: Modal, id = '') {
    setModal(m)
    setTarget(id)
    if (m) setMobile(false)
  }
  function focus() {
    requestAnimationFrame(() => input.current?.focus())
  }
  function updateChat(id: string, patch: Partial<Chat>) {
    if (id === tempChat?.id) {
      setTempChat((c) => (c ? { ...c, ...patch } : null))
      return
    }
    setData((d) => ({ ...d, chats: d.chats.map((c) => (c.id === id ? { ...c, ...patch } : c)) }))
  }
  function patchMessage(id: string, patch: Partial<Message>) {
    if (!chat) return
    updateChat(chat.id, { messages: chat.messages.map((m) => (m.id === id ? { ...m, ...patch } : m)) })
  }
  useEffect(() => {
    try {
      const saved = unpack(localStorage.getItem(key))
      setData(saved)
      const route = routeFromHash(location.hash, saved)
      setView(route.view)
      setActive(route.active)
      setProjectId(route.projectId)
      if (location.hash !== hashFromRoute(route))
        history.replaceState(null, '', location.pathname + location.search + hashFromRoute(route))
    } catch {
      setError(true)
    }
    setReady(true)
    if (innerWidth > 760) focus()
    return () => {
      clearTimeout(timer.current)
      run.current = null
    }
  }, [])
  useEffect(() => {
    if (!ready) return
    document.documentElement.lang = en ? 'en' : 'th'
    document.documentElement.dataset.theme = settings.theme
    const title = temp ? tr('แชตชั่วคราว', 'Temporary chat') : chat?.title || tr('แชตใหม่', 'New chat')
    document.title = title + ' · Pond Chat'
  }, [settings.theme, ready, en, temp, chat?.title])
  useEffect(() => {
    if (!ready || generating) return
    try {
      localStorage.setItem(key, JSON.stringify(data))
      setError(false)
    } catch {
      setError(true)
    }
  }, [data, ready, generating])
  useEffect(() => {
    if (!ready) return
    const hash = hashFromRoute({ view, active, projectId }, temp)
    if (location.hash !== hash) history.pushState(null, '', location.pathname + location.search + hash)
  }, [view, active, projectId, temp, ready])
  useEffect(() => {
    if (!ready) return
    const change = () => {
      const route = routeFromHash(location.hash, data)
      const hash = hashFromRoute(route)
      if (location.hash !== hash)
        history.replaceState(null, '', location.pathname + location.search + hash)
      go(route.view, route.projectId)
      setActive(route.active)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  })
  useEffect(() => {
    if (follow.current && scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight
  }, [chat?.messages, active, artifactId])
  useEffect(() => {
    const keydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (mobile) setMobile(false)
        else if (artifactId && !modal) setArtifactId('')
        else if (generating && !modal) stop()
      }
      if (!(e.metaKey || e.ctrlKey) || modal) return
      const k = e.key.toLowerCase()
      if (k === 'k') {
        e.preventDefault()
        open('search')
      }
      if (k === 'u') {
        e.preventDefault()
        if (view === 'home') pick.current?.click()
      }
      if (k === '/' || k === '?') {
        e.preventDefault()
        open('shortcuts')
      }
      if ((k === 'o' && e.shiftKey) || k === 'j') {
        e.preventDefault()
        go('home')
      }
    }
    document.addEventListener('keydown', keydown)
    return () => document.removeEventListener('keydown', keydown)
  })
  function reset() {
    fileBatch.current++
    setAttachment(null)
    setTool('')
    stop()
    open(null)
    setMobile(false)
    setActive('')
    setTempChat(null)
    setTemp(false)
    setFiles([])
    setDraft('')
    setArtifactId('')
    follow.current = true
  }
  function go(next: View, id = '') {
    reset()
    setProjectId(id)
    setView(next)
    if (next === 'home') focus()
  }
  function select(c: Chat) {
    go('home', c.project || '')
    setActive(c.id)
  }
  function start(prompt: string, id = '') {
    go('home', id)
    setDraft(prompt)
    focus()
  }
  function togglePrivate() {
    const on = !temp
    go('home')
    setTemp(on)
  }
  function saveProject(p: Project) {
    setData((d) => ({
      ...d,
      projects: d.projects.some((a) => a.id === p.id)
        ? d.projects.map((a) => (a.id === p.id ? p : a))
        : [p, ...d.projects],
    }))
    open(null)
  }
  function deleteProject() {
    setData((d) => withoutProject(d, target))
    if (projectId === target) {
      setProjectId('')
      if (view === 'project') setView('projects')
    }
    open(null)
  }
  function deleteChat() {
    if (active === target) go('home')
    setData((d) => ({ ...d, chats: d.chats.filter((c) => c.id !== target) }))
    open(null)
  }
  function chooseProject(id: string) {
    setProjectId(id)
    if (chat && !temp) updateChat(chat.id, { project: id })
  }
  function send(text = draft, attached = files, before?: Message[], branch = false) {
    if ((!text.trim() && !attached.length) || run.current) return
    const fork = branch && !temp
    const id = fork ? uid() : chat?.id || uid(),
      time = Date.now(),
      history = before ?? chat?.messages ?? []
    const user: Message = { id: uid(), role: 'user', text: text.trim(), files: attached }
    const answer: Message = {
      id: uid(),
      role: 'assistant',
      text: '',
      model:
        settings.model + ' · ' + efforts[settings.effort] + (settings.daybreak ? ' · Daybreak' : ''),
    }
    const response = reply({
      tool,
      text: user.text,
      files: attached,
      history: settings.memory ? history.slice(-8).map((m) => m.text) : [],
      project: project?.title,
      instructions: [settings.personal, project?.instructions].filter(Boolean).join('\n'),
      search: tool === 'web' || tool === 'research',
      model: settings.model,
      style: settings.style,
      thinking: settings.effort > 1 || settings.daybreak,
    })
    const next: Chat = {
      id,
      updated: time,
      project: projectId || undefined,
      pinned: fork ? false : chat?.pinned,
      title: fork
        ? tr('แยกแชต · ', 'Branch · ') + titleOf(text, attached)
        : chat?.title || titleOf(text, attached),
      messages: [...history, user, answer],
    }
    if (temp) setTempChat(next)
    else setData((d) => ({ ...d, chats: [next, ...d.chats.filter((c) => c.id !== id)] }))
    if (!before) {
      fileBatch.current++
      setDraft('')
      setFiles([])
    }
    setActive(id)
    setArtifactId('')
    setView('home')
    setGenerating(true)
    if (tool === 'canvas' || tool === 'code') setTool('')
    follow.current = true
    if (innerWidth > 760) focus()
    const current = { chatId: id, messageId: answer.id, offset: 0, full: { ...answer, ...response } }
    run.current = current
    const once = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    function tick() {
      if (run.current !== current) return
      current.offset += once
        ? current.full.text.length
        : Math.max(6, Math.ceil(current.full.text.length / 48))
      const done = current.offset >= current.full.text.length
      append(
        current,
        done ? current.full : { ...answer, text: current.full.text.slice(0, current.offset) },
        temp,
      )
      if (done) {
        if (current.full.artifact && settings.auto) setArtifactId(answer.id)
        setGenerating(false)
        run.current = null
      } else window.setTimeout(tick, 24)
    }
    window.setTimeout(tick, once ? 70 : 350)
  }
  function append(r: Run, m: Message, privateMode: boolean) {
    const assign = (c: Chat) =>
      c.id === r.chatId
        ? { ...c, messages: c.messages.map((old) => (old.id === r.messageId ? m : old)) }
        : c
    if (privateMode) setTempChat((c) => (c ? assign(c) : null))
    else setData((d) => ({ ...d, chats: d.chats.map(assign) }))
  }
  function stop() {
    const r = run.current
    if (!r) return
    run.current = null
    append(
      r,
      {
        id: r.messageId,
        role: 'assistant',
        model: r.full.model,
        text: r.full.text.slice(0, r.offset) || tr('หยุดการตอบแล้ว', 'Response stopped'),
      },
      temp,
    )
    setGenerating(false)
  }
  function retry(index: number) {
    const m = chat?.messages[index - 1]
    if (m?.role === 'user')
      send(m.text, m.files || [], chat?.messages.slice(0, index - 1), !!chat?.messages[index].artifact)
  }
  function exportChat(c: Chat) {
    download('chat-' + c.id + '.md', chatFile(c))
  }
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      notify(tr('คัดลอกแล้ว', 'Copied'))
    } catch {
      notify(tr('คัดลอกไม่ได้ โปรดเลือกข้อความเอง', 'Select the text to copy manually'))
    }
  }
  async function addFiles(list: File[]) {
    const batch = fileBatch.current
    const result: FileItem[] = []
    for (const file of list.slice(0, 5 - files.length)) {
      if (batch !== fileBatch.current) return
      if (file.size > 4_000_000) {
        notify(tr('ขนาดไฟล์ต้องไม่เกิน 4 MB', 'Maximum file size is 4 MB'))
        continue
      }
      const f: FileItem = { name: file.name }
      try {
        if (/^image\/(png|jpeg|webp|gif)$/.test(file.type)) {
          const bitmap = await createImageBitmap(file)
          const canvas = document.createElement('canvas')
          const factor = Math.min(1, 800 / Math.max(bitmap.width, bitmap.height))
          canvas.width = bitmap.width * factor
          canvas.height = bitmap.height * factor
          canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
          f.image = canvas.toDataURL('image/webp', 0.75)
          bitmap.close()
        } else if (
          file.type.startsWith('text/') ||
          /\.(txt|md|csv|json|[jt]sx?|py|css|html)$/i.test(file.name)
        ) {
          f.content = (await file.text()).slice(0, 24000)
        } else {
          notify(tr('รองรับรูปภาพและไฟล์ข้อความ', 'Use images or text files'))
          continue
        }
        result.push(f)
      } catch {
        notify(tr('ไม่สามารถเปิดไฟล์นี้ได้', 'Could not open this file'))
      }
    }
    if (batch !== fileBatch.current) return
    if (files.length + list.length > 5)
      notify(tr('แนบได้ครั้งละ 5 ไฟล์', 'Attach up to five files at a time'))
    setFiles((old) => [...old, ...result].slice(0, 5))
    focus()
  }
  function showFile(f: FileItem) {
    setAttachment(f)
    open('files')
  }
  function saveArtifact(a: Artifact) {
    patchMessage(artifactId, { artifact: a })
    notify(tr('บันทึกแล้ว', 'Saved'))
  }
  return {
    data,
    ready,
    error,
    view,
    active,
    projectId,
    target,
    modal,
    temp,
    mobile,
    setMobile,
    tool,
    setTool,
    draft,
    setDraft,
    files,
    setFiles,
    generating,
    artifactId,
    setArtifactId,
    notice,
    attachment,
    input,
    pick,
    scroll,
    follow,
    settings,
    en,
    tr,
    chat,
    project,
    item,
    artifact,
    notify,
    prefs,
    open,
    focus,
    updateChat,
    patchMessage,
    go,
    select,
    start,
    togglePrivate,
    saveProject,
    deleteProject,
    deleteChat,
    chooseProject,
    send,
    stop,
    retry,
    exportChat,
    copy,
    addFiles,
    showFile,
    saveArtifact,
  }
}
export type Controller = ReturnType<typeof useWorkspace>
