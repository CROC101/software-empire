'use client'

import { useEffect, useRef, useState } from 'react'
import { Mic, Square, Volume2 } from 'lucide-react'
import type { Controller } from './useWorkspace'
import { Dialog } from './ui'
import './voice.css'

// Support the prefixed and unprefixed implementations without a browser polyfill.
type Recognizer = {
  lang: string
  interimResults: boolean
  onstart: () => void
  onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void
  onerror: (event: { error: string }) => void
  onend: () => void
  start(): void
  stop(): void
  abort(): void
}
type Constructor = new () => Recognizer
type Browser = Window & { SpeechRecognition?: Constructor; webkitSpeechRecognition?: Constructor }

function recognizer() {
  const browser = window as Browser
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition
}

function append(text: string, next: string) {
  return text + (text && !/\s$/.test(text) ? ' ' : '') + next
}

export function Voice({ w }: { w: Controller }) {
  if (w.modal !== 'dictate' && w.modal !== 'voice') return null
  return <VoiceSession key={w.modal} w={w} />
}

function VoiceSession({ w }: { w: Controller }) {
  const { tr, en } = w
  const voice = w.modal === 'voice'
  const [text, setText] = useState('')
  const [language, setLanguage] = useState(en ? 'en-US' : 'th-TH')
  const [hasMic, setHasMic] = useState(false)
  const [hasSpeech, setHasSpeech] = useState(false)
  const [state, setState] = useState<'idle' | 'waiting' | 'listening' | 'stopping'>('idle')
  const [playing, setPlaying] = useState(false)
  const [problem, setProblem] = useState('')
  const mic = useRef<Recognizer | null>(null)
  const audio = useRef<SpeechSynthesisUtterance | null>(null)
  const stopTimer = useRef<number | undefined>(undefined)
  const busy = state !== 'idle'
  const last = w.chat?.messages
    .slice()
    .reverse()
    .find((m) => m.role === 'assistant' && m.text.trim())?.text

  useEffect(() => {
    setHasMic(Boolean(recognizer()))
    setHasSpeech(Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance))
    return () => {
      clearTimeout(stopTimer.current)
      const session = mic.current
      mic.current = null
      session?.abort()
      if (audio.current) {
        audio.current = null
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  function start() {
    const Recognition = recognizer()
    if (!Recognition || mic.current || audio.current) return
    setProblem('')
    try {
      const session = new Recognition()
      mic.current = session
      session.lang = language
      session.interimResults = true
      session.onstart = () => {
        if (mic.current === session) setState('listening')
      }
      session.onresult = (event) => {
        if (mic.current !== session) return
        const phrase = Array.from(event.results, (result) => result[0]?.transcript || '')
          .join('')
          .trim()
        if (phrase) setText(append(text, phrase))
      }
      session.onend = () => {
        if (mic.current !== session) return
        clearTimeout(stopTimer.current)
        mic.current = null
        setState('idle')
      }
      session.onerror = (event) => {
        if (mic.current !== session) return
        session.onend()
        if (event.error === 'aborted') return
        if (['not-allowed', 'service-not-allowed'].includes(event.error)) {
          setProblem(
            tr(
              'ไม่ได้รับสิทธิ์ใช้ไมโครโฟน พิมพ์ข้อความแทนได้',
              'Microphone access was denied. You can type below.',
            ),
          )
        } else if (event.error === 'no-speech') {
          setProblem(
            tr(
              'ไม่ได้ยินเสียงพูด ลองอีกครั้งหรือพิมพ์ข้อความ',
              'No speech detected. Try again or type below.',
            ),
          )
        } else {
          setProblem(
            tr(
              'ถอดเสียงไม่ได้ ลองตรวจไมโครโฟนและการเชื่อมต่อ หรือพิมพ์ข้อความ',
              'Transcription failed. Check your microphone and connection or type below.',
            ),
          )
        }
      }
      setState('waiting')
      session.start()
    } catch {
      mic.current = null
      setState('idle')
      setProblem(
        tr(
          'เปิดไมโครโฟนไม่ได้ พิมพ์ข้อความแทนได้',
          'Could not start the microphone. You can type below.',
        ),
      )
    }
  }

  function stop() {
    const session = mic.current
    if (!session) return
    if (state === 'waiting') {
      session.onend()
      session.abort()
      return
    }
    setState('stopping')
    // Keep the interim transcript editable even if the browser never returns a final result.
    stopTimer.current = window.setTimeout(() => {
      if (mic.current !== session) return
      session.onend()
      session.abort()
    }, 3000)
    session.stop()
  }

  function listen() {
    if (audio.current) {
      audio.current = null
      window.speechSynthesis.cancel()
      setPlaying(false)
      return
    }
    if (!hasSpeech || mic.current) return
    setProblem('')
    const sample = tr(
      'สวัสดี วันนี้อยากคุยเรื่องอะไรดี',
      'Hello, what would you like to talk about today?',
    )
    const utterance = new SpeechSynthesisUtterance(last || sample)
    utterance.lang = /[ก-๙]/.test(utterance.text) ? 'th-TH' : 'en-US'
    audio.current = utterance
    setPlaying(true)
    const done = (failed = false) => {
      if (audio.current !== utterance) return
      audio.current = null
      setPlaying(false)
      if (failed)
        setProblem(tr('เครื่องนี้อ่านออกเสียงไม่ได้', 'Unable to play this voice on your device.'))
    }
    utterance.onend = () => done()
    utterance.onerror = () => done(true)
    try {
      window.speechSynthesis.speak(utterance)
    } catch {
      done(true)
    }
  }

  function insert() {
    if (busy || !text.trim()) return
    w.setDraft((draft) => append(draft, text.trim()))
    w.open(null)
    w.focus()
  }

  const title = voice ? tr('โหมดเสียง', 'Voice mode') : tr('ป้อนตามคำบอก', 'Dictate')
  return (
    <Dialog title={title} close={() => w.open(null)} en={en} className="voice-dialog">
      <div className="voice-body">
        {voice && hasSpeech && (
          <button type="button" className="voice-play" disabled={busy} onClick={listen}>
            {playing ? <Square size={16} fill="currentColor" /> : <Volume2 size={17} />}
            {playing
              ? tr('หยุดอ่าน', 'Stop reading')
              : last
                ? tr('ฟังคำตอบล่าสุด', 'Read last response')
                : tr('ฟังเสียงตัวอย่าง', 'Play sample voice')}
          </button>
        )}
        {voice && !hasSpeech && (
          <p>
            {tr('เบราว์เซอร์นี้ไม่รองรับการอ่านออกเสียง', 'Read-aloud is unavailable in this browser.')}
          </p>
        )}
        {(hasMic || (voice && hasSpeech)) && (
          <p id="voice-disclosure">
            {hasMic &&
              tr(
                'เมื่อกดเริ่มพูด เบราว์เซอร์อาจส่งเสียงไปยังบริการถอดเสียง',
                'Starting dictation may send audio to your browser’s speech service.',
              )}
            {voice &&
              hasSpeech &&
              tr(
                ' เมื่อกดฟัง เบราว์เซอร์อาจส่งข้อความไปยังบริการอ่านออกเสียง',
                ' Read-aloud may send the text to a speech service.',
              )}
          </p>
        )}
        {hasMic ? (
          <div className="voice-controls">
            <select
              aria-label={tr('ภาษาที่พูด', 'Spoken language')}
              value={language}
              disabled={busy}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option value="th-TH">ไทย</option>
              <option value="en-US">English</option>
            </select>
            <button
              type="button"
              className="voice-mic"
              data-active={busy}
              aria-describedby="voice-disclosure"
              onClick={busy ? stop : start}
              disabled={playing || state === 'stopping'}
            >
              {busy ? <Square size={14} fill="currentColor" /> : <Mic size={17} />}
              <span aria-live="polite">
                {state === 'waiting'
                  ? tr('ยกเลิกคำขอ', 'Cancel request')
                  : state === 'stopping'
                    ? tr('กำลังหยุด…', 'Stopping…')
                    : state === 'listening'
                      ? tr('หยุดฟัง', 'Stop listening')
                      : tr('เริ่มพูด', 'Start dictation')}
              </span>
            </button>
          </div>
        ) : (
          <p>
            {tr(
              'เบราว์เซอร์นี้ไม่รองรับการถอดเสียง พิมพ์ข้อความด้านล่างแทนได้',
              'Dictation is unavailable in this browser. Type your message below.',
            )}
          </p>
        )}
        {problem && (
          <p className="voice-problem" role="status">
            {problem}
          </p>
        )}
        <label className="voice-input">
          {tr('ตรวจทานข้อความ', 'Review transcript')}
          <textarea
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            readOnly={busy}
            placeholder={
              state === 'listening'
                ? tr('กำลังฟัง…', 'Listening…')
                : tr('พิมพ์หรือแก้ไขข้อความที่นี่', 'Type or edit your message here')
            }
          />
        </label>
        <div className="voice-actions">
          <button type="button" onClick={() => w.open(null)}>
            {tr('ยกเลิก', 'Cancel')}
          </button>
          <button type="button" onClick={insert} disabled={busy || !text.trim()}>
            {tr('ใส่ในช่องแชต', 'Insert into chat')}
          </button>
        </div>
      </div>
    </Dialog>
  )
}
