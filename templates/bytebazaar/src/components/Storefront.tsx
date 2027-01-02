'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import {
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronRight,
  Flame,
  Heart,
  LayoutGrid,
  Menu,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  X,
  Gamepad2,
  SearchX,
  CircleHelp,
} from 'lucide-react'
import { games, type Lang, type Product } from '@/data/catalog'
import { copy } from '@/data/text'
import {
  art,
  byId,
  defaults,
  flip,
  gameName,
  initial,
  key,
  restore,
  results,
  complete,
  type Category,
  type Filters,
  type Store,
} from '@/lib/shop'
import { Brand } from './Brand'
import { Spotlight } from './Spotlight'
import { Listing } from './Listing'
import { Panels, type Panel } from './Panels'

const batch = 12

export default function Storefront() {
  const [store, setStore] = useState<Store>(initial)
  const [ready, setReady] = useState(false)
  const [feature, setFeature] = useState(0)
  const [storageError, setStorageError] = useState(false)
  const [filters, setFilters] = useState(defaults)
  const [limit, setLimit] = useState(batch)
  const [panel, setPanel] = useState<Panel>(null)
  const [menu, setMenu] = useState<'language' | 'games' | 'mobile' | null>(null)
  const [notice, setNotice] = useState<{ product: Product } | null>(null)
  const categoryBar = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ left: false, right: false })
  const header = useRef<HTMLElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const t = copy[store.lang]
  useEffect(() => {
    const row = categoryBar.current!
    const sync = () =>
      setEdges({
        left: row.scrollLeft > 1,
        right: row.scrollLeft + row.clientWidth < row.scrollWidth - 1,
      })
    const observer = new ResizeObserver(sync)
    observer.observe(row)
    for (const child of row.children) observer.observe(child)
    row.addEventListener('scroll', sync, { passive: true })
    return () => {
      observer.disconnect()
      row.removeEventListener('scroll', sync)
    }
  }, [])

  useEffect(() => {
    try {
      setStore(restore(localStorage.getItem(key)))
    } catch {
      setStorageError(true)
    }
    const loadLink = () => {
      const item = byId.get(location.hash.match(/^#item\/([a-z0-9-]+)$/)?.[1] ?? '')
      setPanel((current) =>
        item ? { kind: 'detail', item } : current?.kind === 'detail' ? null : current,
      )
    }
    loadLink()
    window.addEventListener('hashchange', loadLink)
    setReady(true)
    return () => window.removeEventListener('hashchange', loadLink)
  }, [])
  useEffect(() => {
    document.documentElement.lang = store.lang
    if (ready) {
      try {
        localStorage.setItem(key, JSON.stringify(store))
      } catch {
        setStorageError(true)
      }
    }
  }, [store, ready])
  useEffect(() => {
    if (!menu) return
    function outside(e: PointerEvent) {
      if (!header.current?.contains(e.target as Node)) setMenu(null)
    }
    function esc(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenu(null)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', esc)
    }
  }, [menu])
  useEffect(() => {
    if (!notice) return
    const timeout = setTimeout(() => setNotice(null), 3500)
    return () => clearTimeout(timeout)
  }, [notice])

  const items = results(filters)
  const refining = !!(filters.region || filters.low || filters.high || filters.sale || filters.tag)
  const heading = filters.q.trim()
    ? t.hits
    : filters.series ||
      (filters.game !== 'all' ? gameName(filters.game) : refining ? t.inventory : t.catalog)
  const open = (p: Panel) => {
    if (p?.kind === 'detail') {
      const url = '#item/' + p.item.id
      if (location.hash !== url) window.history.pushState(null, '', url)
    } else if (location.hash.startsWith('#item/')) {
      window.history.replaceState(null, '', location.pathname + location.search)
    }
    setMenu(null)
    setNotice(null)
    setPanel(p)
  }
  const update = (patch: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...patch }))
    setLimit(batch)
  }
  function choose(game: Category, series = '', scroll = true) {
    open(null)
    update({ ...defaults, game, series })
    requestAnimationFrame(() => {
      const row = categoryBar.current
      const target = row?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
      if (row && target)
        row.scrollTo({ left: target.offsetLeft - (row.clientWidth - target.offsetWidth) / 2 })
      if (scroll) row?.scrollIntoView({ block: 'start' })
    })
  }
  const home = () => {
    choose('all', '', false)
    setFeature(0)
    window.scrollTo({ top: 0 })
  }
  const changeLang = (lang: Lang) => {
    setStore((s) => ({ ...s, lang }))
    setMenu(null)
  }
  const favorite = (p: Product) => setStore((s) => ({ ...s, saved: flip(s.saved, p.id) }))
  function add(p: Product, go = false) {
    if (store.cart.includes(p.id)) return open({ kind: 'cart' })
    setStore((s) => ({ ...s, cart: [...s.cart, p.id] }))
    if (go) open({ kind: 'cart' })
    else setNotice({ product: p })
  }
  function order() {
    if (!store.cart.length) return
    setStore(complete(store, Date.now()))
    open({ kind: 'done' })
  }

  const language = (
    <div className="popAnchor">
      <button
        className="langButton"
        aria-label={t.language}
        aria-expanded={menu === 'language'}
        onClick={() => setMenu(menu === 'language' ? null : 'language')}
      >
        <span aria-hidden className={'flag ' + store.lang} />
        {store.lang.toUpperCase()}
        <ChevronDown size={14} />
      </button>
      {menu === 'language' && (
        <div className="popup language">
          {(['th', 'en'] as const).map((l) => (
            <button key={l} lang={l} onClick={() => changeLang(l)}>
              <span className={'flag ' + l} />
              {copy[l].languageLabel}
              {l === store.lang && <Check size={15} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
  const infoLinks = (
    <>
      <button onClick={() => open({ kind: 'how' })}>{t.how}</button>
      <button onClick={() => open({ kind: 'orders' })}>{t.history}</button>
    </>
  )

  return (
    <>
      <a className="skip" href="#catalog">
        {t.skip}
      </a>
      <header ref={header} className="mast">
        <div className="wrap headerRow">
          <button
            aria-label={t.menu}
            className="mobileMenu iconBtn"
            aria-expanded={menu === 'mobile'}
            onClick={() => setMenu(menu === 'mobile' ? null : 'mobile')}
          >
            {menu === 'mobile' ? <X /> : <Menu />}
          </button>
          <button onClick={home} className="home" aria-label={'BYTEBZR ' + t.home}>
            <Brand />
          </button>
          <nav className="siteLinks">
            <button className={filters.game === 'all' ? 'current' : ''} onClick={home}>
              {t.home}
            </button>
            <div className="popAnchor">
              <button
                className={filters.game !== 'all' ? 'current' : ''}
                aria-expanded={menu === 'games'}
                onClick={() => setMenu(menu === 'games' ? null : 'games')}
              >
                {t.games}
                <ChevronDown size={15} />
              </button>
              {menu === 'games' && (
                <div className="popup gameMenu">
                  <button onClick={() => choose('all')}>
                    <LayoutGrid size={20} />
                    {t.inventory}
                  </button>
                  {games.map((g) => (
                    <button key={g.id} onClick={() => choose(g.id)}>
                      <GameCover game={g.id} />
                      {g.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {infoLinks}
          </nav>
          <div className="utilities">
            {language}
            <span className="rule" />
            <button
              className="favoriteButton iconBtn"
              aria-label={t.favorites}
              onClick={() => open({ kind: 'favorites' })}
            >
              <Heart size={22} />
              {store.saved.length > 0 && <b>{store.saved.length}</b>}
            </button>
            <button
              className="cartButton primary"
              onClick={() => open({ kind: 'cart' })}
              aria-label={t.cart + ' ' + store.cart.length}
            >
              <ShoppingCart size={20} strokeWidth={2.2} />
              <span>{t.cart}</span>
              <b>{store.cart.length}</b>
            </button>
          </div>
          {menu === 'mobile' && (
            <nav className="mobileLinks popup">
              <button onClick={home}>{t.home}</button>
              <button onClick={() => choose('all')}>{t.inventory}</button>
              {infoLinks}
            </nav>
          )}
        </div>
      </header>
      <main className="wrap">
        <Spotlight lang={store.lang} choose={choose} position={feature} setPosition={setFeature} />
        <section id="catalog" aria-label={t.inventory}>
          <div className="rail">
            <div ref={categoryBar} className="categories" aria-label={t.games} role="group">
              <button
                className="allGames"
                aria-pressed={filters.game === 'all'}
                onClick={() => choose('all', '', false)}
              >
                <LayoutGrid size={20} strokeWidth={2.3} />
                {t.all}
              </button>
              {games.map((g) => (
                <button
                  key={g.id}
                  aria-pressed={filters.game === g.id}
                  onClick={() => choose(g.id, '', false)}
                >
                  <GameCover game={g.id} />
                  {g.name}
                </button>
              ))}
            </div>
            {(['left', 'right'] as const).map((side) => (
              <button
                className={'railMove ' + side}
                key={side}
                hidden={!edges[side]}
                aria-label={side === 'left' ? t.prev : t.next}
                onClick={() => {
                  const row = categoryBar.current!
                  row.scrollBy({
                    left: Math.max(160, row.clientWidth - 110) * (side === 'left' ? -1 : 1),
                  })
                }}
              >
                <ChevronRight size={32} />
              </button>
            ))}
          </div>
          <div className="toolbar">
            <div className="catalogTitle">
              {filters.game === 'all' ? (
                <Flame className="fire" size={29} fill="currentColor" strokeWidth={1.4} />
              ) : (
                <Gamepad2 size={29} />
              )}
              <h2>{heading}</h2>
              <span aria-live="polite">
                {items.length} {t.count}
              </span>
            </div>
            <div className="tools">
              <div className="search">
                <Search size={19} />
                <input
                  type="search"
                  ref={search}
                  placeholder={t.search}
                  aria-label={t.search}
                  value={filters.q}
                  onChange={(e) => update({ q: e.target.value })}
                />
                {filters.q && (
                  <button
                    type="button"
                    aria-label={t.clear}
                    onClick={() => {
                      update({ q: '' })
                      search.current?.focus()
                    }}
                  >
                    <X size={17} />
                  </button>
                )}
              </div>
              <button
                className={'filterButton control' + (refining ? ' active' : '')}
                aria-label={t.filters}
                onClick={() => open({ kind: 'filters' })}
              >
                <SlidersHorizontal size={17} />
                <span>{t.filters}</span>
              </button>
              <label className="sort control">
                <ArrowUpDown size={17} />
                <span>
                  {
                    { featured: t.recommended, ascending: t.low, descending: t.high, discount: t.best }[
                      filters.order
                    ]
                  }
                </span>
                <ChevronDown size={15} />
                <select
                  aria-label={t.sort}
                  value={filters.order}
                  onChange={(e) => update({ order: e.target.value as Filters['order'] })}
                >
                  <option value="featured">{t.recommended}</option>
                  <option value="ascending">{t.low}</option>
                  <option value="descending">{t.high}</option>
                  <option value="discount">{t.best}</option>
                </select>
              </label>
            </div>
          </div>
          {(refining || filters.series) && (
            <div className="currentFilters">
              {filters.series && <span>{filters.series}</span>}
              {filters.region && <span>{filters.region}</span>}
              {filters.tag && <span>{filters.tag.toUpperCase()}</span>}
              {(filters.low || filters.high) && (
                <span>
                  ฿{filters.low || 0} – {filters.high ? '฿' + filters.high : '∞'}
                </span>
              )}
              {filters.sale && <span>{t.sale}</span>}
              <button onClick={() => update({ ...defaults, game: filters.game, q: filters.q })}>
                <X size={15} />
                {t.reset}
              </button>
            </div>
          )}
          {!items.length ? (
            <div className="empty">
              <SearchX size={38} />
              <h3>{t.noMatches}</h3>
              <p>{t.noMatchesBody}</p>
              <button className="secondary" onClick={() => choose('all')}>
                {t.reset}
              </button>
            </div>
          ) : (
            <div className="listings">
              {items.slice(0, limit).map((p, i) => (
                <Listing
                  key={p.id}
                  item={p}
                  lang={store.lang}
                  saved={store.saved.includes(p.id)}
                  inCart={store.cart.includes(p.id)}
                  priority={i < 4}
                  view={() => open({ kind: 'detail', item: p })}
                  favorite={() => favorite(p)}
                  add={() => add(p)}
                />
              ))}
            </div>
          )}
          {limit < items.length && (
            <button className="secondary load" onClick={() => setLimit((n) => n + batch)}>
              {t.more} <ChevronDown size={18} />
            </button>
          )}
        </section>
      </main>
      <footer>
        <div className="wrap">
          <div className="footHead">
            <Brand />
            <div>
              {infoLinks}
              <button onClick={() => open({ kind: 'how' })}>
                <CircleHelp size={17} /> {t.help}
              </button>
            </div>
            <button onClick={home} aria-label={t.backTop} className="iconBtn">
              <ArrowUp />
            </button>
          </div>
          <div className="footLine">
            <span>
              {t.demo} · {t.demoInfo}
            </span>
            <span>{t.rights}</span>
          </div>
        </div>
      </footer>
      {notice && (
        <div className="toast" role="status">
          <Check size={18} />
          <span>{notice.product.title[store.lang]}</span>
          <button onClick={() => open({ kind: 'cart' })}>{t.viewCart}</button>
        </div>
      )}
      {storageError && (
        <div className="storageError" role="alert">
          {t.storage}
        </div>
      )}
      {panel && (
        <Panels
          panel={panel}
          store={store}
          filters={filters}
          storageError={storageError}
          open={open}
          apply={(f) => {
            update(f)
            open(null)
          }}
          browse={() => choose('all')}
          favorite={favorite}
          add={(p) => add(p, true)}
          remove={(id) => setStore((s) => ({ ...s, cart: s.cart.filter((i) => i !== id) }))}
          order={order}
        />
      )}
    </>
  )
}

function GameCover({ game }: { game: Product['game'] }) {
  return (
    <Image
      width={30}
      height={30}
      className="gameCover"
      alt=""
      src={art({ game, art: game === 'valorant' ? 2 : 1 })}
    />
  )
}
