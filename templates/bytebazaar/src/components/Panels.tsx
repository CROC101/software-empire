import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Heart,
  Info,
  Link2,
  ReceiptText,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react'
import { products, type Product } from '@/data/catalog'
import { copy, type Copy } from '@/data/text'
import {
  art,
  byId,
  defaults,
  fromIds,
  gameName,
  money,
  results,
  total,
  type Filters,
  type Store,
} from '@/lib/shop'
import { Price, Badge } from './Listing'

export type Panel =
  | null
  | { kind: 'detail'; item: Product; from?: 'favorites' | 'cart' }
  | { kind: 'how' | 'orders' | 'filters' | 'favorites' | 'cart' | 'review' | 'done' }

type Props = {
  panel: NonNullable<Panel>
  store: Store
  filters: Filters
  storageError: boolean
  open: (p: Panel) => void
  apply: (f: Filters) => void
  browse: () => void
  favorite: (p: Product) => void
  add: (p: Product) => void
  remove: (id: string) => void
  order: () => void
}

export function Panels(props: Props) {
  const { panel, store, open, browse, add, remove, favorite, storageError } = props
  const { lang } = store
  const t = copy[lang]
  const kind = panel.kind
  const dialog = useRef<HTMLDialogElement>(null)
  const [share, setShare] = useState<'idle' | 'copied' | 'manual'>('idle')
  const title = {
    detail: t.details,
    favorites: t.favorites,
    how: t.how,
    orders: t.history,
    filters: t.filters,
    cart: t.cart,
    review: t.review,
    done: t.done,
  }[kind]
  const back = panel.kind === 'detail' ? panel.from : kind === 'review' ? 'cart' : undefined
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  useEffect(() => {
    const el = dialog.current!
    el.scrollTop = 0
    setShare('idle')
    el.querySelector<HTMLButtonElement>('.dismiss')?.focus({ preventScroll: true })
  }, [kind])
  useEffect(() => {
    if (share !== 'copied') return
    const timer = setTimeout(() => setShare('idle'), 2500)
    return () => clearTimeout(timer)
  }, [share])
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(location.href)
      setShare('copied')
    } catch {
      setShare('manual')
    }
  }
  const demo = (
    <p className="info">
      <Info size={17} />
      {t.demoInfo}
    </p>
  )
  const local = <p className="note">{storageError ? t.storage : t.local}</p>
  const cart = fromIds(store.cart)
  const saved = fromIds(store.saved)
  const full = cart.reduce((n, p) => n + (p.original || p.price), 0)
  const list = kind === 'favorites' ? saved : cart
  const p = panel.kind === 'detail' ? panel.item : null
  const isSaved = !!p && store.saved.includes(p.id)
  const empty = (heading: string, body: string, icon: React.ReactNode) => (
    <div className="empty">
      {icon}
      <h3>{heading}</h3>
      <p>{body}</p>
      <button className="primary" onClick={browse}>
        {t.browse}
        <ArrowRight size={18} />
      </button>
    </div>
  )

  return (
    <dialog
      className={'panel panel-' + kind}
      ref={dialog}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault()
        open(null)
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) open(null)
      }}
    >
      <div className="panelBody">
        <div className="panelHead">
          {back && (
            <button className="iconBtn" aria-label={t.back} onClick={() => open({ kind: back })}>
              <ArrowLeft size={21} />
            </button>
          )}
          <h2 id="dialog-title">{title}</h2>
          {p && (
            <button className="textLink share" onClick={copyLink} aria-live="polite">
              {share === 'copied' ? <Check size={16} /> : <Link2 size={16} />}
              {share === 'copied' ? t.copied : t.share}
            </button>
          )}
          <button className="iconBtn dismiss" onClick={() => open(null)} aria-label={t.close}>
            <X size={22} />
          </button>
        </div>
        {p && (
          <div className="detail">
            {share === 'manual' && (
              <input
                className="manualLink"
                readOnly
                aria-label={t.share}
                value={location.href}
                onFocus={(e) => e.currentTarget.select()}
              />
            )}
            <div className="detailArt">
              <Image src={art(p)} width={828} height={462} alt="" />
              <Badge tag={p.tag} />
              <button
                className="heart"
                aria-label={isSaved ? t.unsave : t.save}
                aria-pressed={isSaved}
                onClick={() => favorite(p)}
              >
                <Heart size={18} fill={isSaved ? 'currentColor' : 'none'} />
              </button>
            </div>
            <div className="meta">
              <span>{gameName(p.game)}</span>
              <i />
              {t.region} {p.region}
              <small>{p.id.toUpperCase()}</small>
            </div>
            <h3>{p.title[lang]}</h3>
            <p>{p.details[lang]}</p>
            <div className="chips">
              {p.specs.map((s) => (
                <span key={s.th}>
                  <Check size={15} />
                  {s[lang]}
                </span>
              ))}
            </div>
            <div className="panelTotal">
              <Price item={p} />
              <button className="primary" onClick={() => add(p)}>
                <ShoppingCart size={19} />
                {store.cart.includes(p.id) ? t.viewCart : t.add}
              </button>
            </div>
            {demo}
          </div>
        )}
        {kind === 'filters' && <FilterForm t={t} value={props.filters} apply={props.apply} />}
        {kind === 'how' && (
          <div className="instructions">
            <h3>{t.howTitle}</h3>
            {[
              [t.step1, t.desc1],
              [t.step2, t.desc2],
              [t.step3, t.desc3],
            ].map(([h, d], i) => (
              <div key={i}>
                <b>{i + 1}</b>
                <div>
                  <strong>{h}</strong>
                  <p>{d}</p>
                </div>
              </div>
            ))}
            <h3>{t.help}</h3>
            {[
              [t.question1, t.answer1],
              [t.question2, t.answer2],
            ].map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <ChevronDown size={18} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
            <button className="primary full" onClick={browse}>
              {t.browse}
              <ArrowRight size={18} />
            </button>
          </div>
        )}
        {kind === 'orders' &&
          (!store.orders.length ? (
            empty(t.emptyHistory, t.emptyHistoryBody, <ReceiptText size={40} />)
          ) : (
            <div className="orderHistory">
              {local}
              {store.orders.map((o, i) => (
                <details key={o.id} open={i === 0}>
                  <summary>
                    <span>
                      {o.id}
                      <small>
                        {new Date(o.created).toLocaleString(lang === 'th' ? 'th-TH' : 'en-GB', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </small>
                    </span>
                    <strong>{money(o.items.reduce((n, p) => n + p.price, 0))}</strong>
                    <ChevronDown size={18} />
                  </summary>
                  {o.items.map((line) => (
                    <div className="orderLine" key={line.id}>
                      <span>{byId.get(line.id)?.title[lang] ?? line.id}</span>
                      <b>{money(line.price)}</b>
                    </div>
                  ))}
                </details>
              ))}
              {demo}
            </div>
          ))}
        {kind === 'done' && (
          <div className="empty success">
            <CheckCircle2 size={52} />
            <h3>{store.orders[0]?.id}</h3>
            <p>{storageError ? t.storage : t.doneBody}</p>
            {demo}
            <button className="primary" onClick={() => open({ kind: 'orders' })}>
              {t.history}
              <ArrowRight size={18} />
            </button>
            <button className="textLink" onClick={browse}>
              {t.browse}
            </button>
          </div>
        )}
        {(kind === 'cart' || kind === 'favorites' || kind === 'review') &&
          (!list.length ? (
            kind === 'favorites' ? (
              empty(t.emptySave, t.emptySaveBody, <Heart size={40} />)
            ) : (
              empty(t.emptyCart, t.emptyCartBody, <ShoppingCart size={40} />)
            )
          ) : (
            <div className="summaryBody">
              {list.map((row) => {
                const itemInfo = (
                  <>
                    <Image src={art(row)} width={88} height={62} alt="" />
                    <span>
                      <small>
                        {gameName(row.game)} · {row.region}
                      </small>
                      <strong>{row.title[lang]}</strong>
                      <b>{money(row.price)}</b>
                    </span>
                  </>
                )
                return (
                  <div className="summaryRow" key={row.id}>
                    {kind === 'review' ? (
                      <div className="lineItem">{itemInfo}</div>
                    ) : (
                      <button
                        className="lineItem"
                        onClick={() => open({ kind: 'detail', item: row, from: kind })}
                      >
                        {itemInfo}
                      </button>
                    )}
                    {kind === 'favorites' && (
                      <button
                        className="iconBtn"
                        onClick={() => add(row)}
                        aria-label={store.cart.includes(row.id) ? t.viewCart : t.add}
                      >
                        {store.cart.includes(row.id) ? <Check size={19} /> : <ShoppingCart size={19} />}
                      </button>
                    )}
                    {kind !== 'review' && (
                      <button
                        className="iconBtn remove"
                        onClick={() => (kind === 'cart' ? remove(row.id) : favorite(row))}
                        aria-label={kind === 'cart' ? t.remove : t.unsave}
                      >
                        {kind === 'cart' ? (
                          <Trash2 size={18} />
                        ) : (
                          <Heart fill="currentColor" size={18} />
                        )}
                      </button>
                    )}
                  </div>
                )
              })}
              {kind === 'favorites' ? (
                local
              ) : (
                <>
                  <div className="totals">
                    <div>
                      {t.subtotal} <span>{money(full)}</span>
                    </div>
                    {full > total(cart) && (
                      <div>
                        {t.savings} <span>−{money(full - total(cart))}</span>
                      </div>
                    )}
                    <div>
                      {t.sum} <strong>{money(total(cart))}</strong>
                    </div>
                  </div>
                  {demo}
                  <button
                    className="primary full"
                    onClick={kind === 'review' ? props.order : () => open({ kind: 'review' })}
                  >
                    {kind === 'review' ? t.confirm : t.review}
                    <ArrowRight size={18} />
                  </button>
                </>
              )}
            </div>
          ))}
      </div>
    </dialog>
  )
}

function FilterForm({ t, value, apply }: { t: Copy; value: Filters; apply: (f: Filters) => void }) {
  const [draft, setDraft] = useState(value)
  const invalid = !!draft.high && Number(draft.high) < Number(draft.low)
  const regions = [
    ...new Set(
      products.filter((p) => draft.game === 'all' || p.game === draft.game).map((p) => p.region),
    ),
  ]
  const update = (patch: Partial<Filters>) => setDraft({ ...draft, ...patch })
  return (
    <form
      className="filterForm"
      onSubmit={(e) => {
        e.preventDefault()
        if (!invalid) apply(draft)
      }}
    >
      <fieldset>
        <legend>{t.priceRange}</legend>
        <div className="range">
          {(['low', 'high'] as const).map((k) => (
            <label key={k}>
              {k === 'low' ? t.min : t.max}
              <input
                inputMode="numeric"
                value={draft[k]}
                placeholder={k === 'low' ? '0' : '∞'}
                onChange={(e) => update({ [k]: e.target.value.replace(/[^0-9]/g, '').slice(0, 8) })}
              />
            </label>
          ))}
        </div>
        {invalid && (
          <p className="error" role="alert">
            {t.invalid}
          </p>
        )}
      </fieldset>
      <fieldset>
        <legend>{t.region}</legend>
        {['', ...regions].map((r) => (
          <button
            type="button"
            key={r}
            aria-pressed={draft.region === r}
            onClick={() => update({ region: r })}
          >
            {r || t.any}
          </button>
        ))}
      </fieldset>
      <fieldset>
        <legend>{t.label}</legend>
        {(['', 'hot', 'rare', 'new'] as const).map((tag) => (
          <button
            type="button"
            key={tag}
            aria-pressed={draft.tag === tag}
            onClick={() => update({ tag })}
          >
            {tag.toUpperCase() || t.any}
          </button>
        ))}
      </fieldset>
      <label className="check">
        <input
          type="checkbox"
          checked={draft.sale}
          onChange={(e) => update({ sale: e.target.checked })}
        />
        {t.sale}
      </label>
      <div className="panelTotal">
        <button
          type="button"
          className="textLink"
          onClick={() => update({ low: '', high: '', tag: '', region: '', sale: defaults.sale })}
        >
          {t.reset}
        </button>
        <button disabled={invalid} className="primary" type="submit">
          {t.show} {results(draft).length} {t.count}
        </button>
      </div>
    </form>
  )
}
