import Image from 'next/image'
import { base } from '@/lib/shop'

export function Brand() {
  return (
    <span className="brand" aria-label="BYTEBZR">
      <Image src={base + '/mark.svg'} alt="" width={43} height={37} priority />
      <span>
        BYTE<b>BZR</b>
      </span>
    </span>
  )
}

// Custom slanted lettering for the featured collection, built from a shared 50-unit cap height.
export function BloxType() {
  return (
    <svg
      className="bloxType"
      viewBox="0 0 440 54"
      aria-label="Blox Fruits"
      role="img"
      fill="currentColor"
    >
      <g transform="translate(10 2) skewX(-10)" fillRule="evenodd">
        <path d="M0 0H36L42 6V20L36 25 42 30V44L36 50H0ZM15 11V20H27V11ZM15 30V39H27V30Z" />
        <path d="M46 0H61V37H81V50H46Z" />
        <path d="M90 0H120L126 6V44L120 50H90L84 44V6ZM99 12V38H111V12Z" />
        <path d="M128 0H145L152 14 159 0H176L161 25 176 50H159L152 36 145 50H128L143 25Z" />
        <g fill="var(--mint)">
          <path d="M191 0H229V12H206V20H226V32H206V50H191Z" />
          <path d="M233 0H269L275 6V26L268 32 277 50H260L252 34H248V50H233ZM248 12V23H260V12Z" />
          <path d="M280 0H295V38H307V0H322V44L316 50H286L280 44Z" />
          <path d="M327 0H342V50H327ZM346 0H385V13H373V50H358V13H346Z" />
          <path d="M395 0H429V12H403V19H424L430 25V44L424 50H388V38H415V31H394L388 25V7Z" />
        </g>
      </g>
    </svg>
  )
}
