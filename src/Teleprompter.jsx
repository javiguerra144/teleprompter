import { useCallback, useEffect, useRef, useState } from 'react'

const SPEED_STEP = 0.1
const FONT_STEP  = 0.2
const SPEED_MIN  = 0.1
const SPEED_MAX  = 10
const FONT_MIN   = 0.8
const FONT_MAX   = 6
const TOC_W      = 210   // sidebar width in px
const SETTINGS_KEY = 'teleprompter-settings'
const DEFAULT_SETTINGS = {
  speed: 1.0,
  fontSize: 2.0,
  mirrored: false,
  showFocusLine: true,
  showToc: true,
}

function clampSetting(value, min, max, fallback) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback
}

function readSettings() {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS

  try {
    const parsed = JSON.parse(window.localStorage.getItem(SETTINGS_KEY) ?? '{}')
    return {
      speed: clampSetting(parsed.speed, SPEED_MIN, SPEED_MAX, DEFAULT_SETTINGS.speed),
      fontSize: clampSetting(parsed.fontSize, FONT_MIN, FONT_MAX, DEFAULT_SETTINGS.fontSize),
      mirrored: typeof parsed.mirrored === 'boolean' ? parsed.mirrored : DEFAULT_SETTINGS.mirrored,
      showFocusLine: typeof parsed.showFocusLine === 'boolean' ? parsed.showFocusLine : DEFAULT_SETTINGS.showFocusLine,
      showToc: typeof parsed.showToc === 'boolean' ? parsed.showToc : DEFAULT_SETTINGS.showToc,
    }
  } catch {
    return DEFAULT_SETTINGS
  }
}

function NoteBlock({ title, html }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={`tp-note ${open ? 'tp-note--open' : ''}`}>
      <button className="tp-note-toggle" onClick={() => setOpen(v => !v)}>
        <span className="tp-note-arrow">{open ? '▾' : '▸'}</span>
        {title}
      </button>
      {open && (
        <div
          className="tp-note-body"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      )}
    </div>
  )
}

function Block({ block, fontSize, tocIdx }) {
  switch (block.type) {
    case 'section':
      return (
        <div className="tp-section-mark" data-toc-idx={tocIdx}>
          {block.text}
        </div>
      )

    case 'subsection':
      return (
        <div className="tp-subsection-mark" data-toc-idx={tocIdx}>
          {block.text}
        </div>
      )

    case 'prose':
      return (
        <div
          className="tp-prose"
          style={{ '--font-size': `${fontSize}rem` }}
          dangerouslySetInnerHTML={{ __html: block.html }}
        />
      )

    case 'code':
      return (
        <pre className="tp-code" style={{ '--font-size': `${fontSize}rem` }}>
          {block.lang && <span className="tp-code-lang">{block.lang}</span>}
          <code>{block.code}</code>
        </pre>
      )

    case 'note':
      return <NoteBlock title={block.title} html={block.html} fontSize={fontSize} />

    default:
      return null
  }
}

export default function Teleprompter({ script, filename, onBack }) {
  const { title, blocks } = script
  const [initialSettings] = useState(readSettings)

  // TOC: only section + subsection blocks, in order
  const tocItems = blocks
    .map((block, blockIdx) => ({ block, blockIdx }))
    .filter(({ block }) => block.type === 'section' || block.type === 'subsection')
    .map(({ block, blockIdx }, tocIdx) => ({ tocIdx, blockIdx, text: block.text, type: block.type }))

  // Map blockIdx → tocIdx for Block rendering
  const blockTocMap = Object.fromEntries(tocItems.map(t => [t.blockIdx, t.tocIdx]))

  // Scroll / playback refs
  const playingRef      = useRef(false)
  const scrollYRef      = useRef(0)
  const lastTimeRef     = useRef(null)
  const contentRef      = useRef(null)
  const wrapRef         = useRef(null)
  const countdownTimer  = useRef(null)

  // TOC tracking
  const sectionElsRef   = useRef([])   // [{ el, tocIdx }] after mount
  const activeTocRef    = useRef(0)
  const tocItemRefs     = useRef([])
  const tocPanelRef     = useRef(null)

  const [playing,        setPlayingState]  = useState(false)
  const [speed,          setSpeedState]    = useState(initialSettings.speed)
  const [fontSize,       setFontSize]      = useState(initialSettings.fontSize)
  const [mirrored,       setMirrored]      = useState(initialSettings.mirrored)
  const [showFocusLine,  setShowFocusLine] = useState(initialSettings.showFocusLine)
  const [showToc,        setShowToc]       = useState(initialSettings.showToc)
  const [activeToc,      setActiveToc]     = useState(0)
  const [countdown,      setCountdown]     = useState(null)  // null | 3 | 2 | 1
  const speedRef = useRef(speed)

  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({
        speed,
        fontSize,
        mirrored,
        showFocusLine,
        showToc,
      }))
    } catch {
      // Ignore storage failures so the teleprompter still works in restricted environments.
    }
  }, [fontSize, mirrored, showFocusLine, showToc, speed])

  const setPlaying = useCallback((val) => {
    if (val) lastTimeRef.current = null
    playingRef.current = val
    setPlayingState(val)
  }, [])

  const adjustSpeed = useCallback((delta) => {
    const next = Math.min(SPEED_MAX, Math.max(SPEED_MIN, +(speedRef.current + delta).toFixed(1)))
    speedRef.current = next
    setSpeedState(next)
  }, [])

  const adjustFont = useCallback((delta) => {
    setFontSize(f => Math.min(FONT_MAX, Math.max(FONT_MIN, +(f + delta).toFixed(1))))
  }, [])

  const reset = useCallback(() => {
    scrollYRef.current = 0
    lastTimeRef.current = null
    if (contentRef.current) contentRef.current.style.transform = 'translateY(0)'
  }, [])

  const cancelCountdown = useCallback(() => {
    if (countdownTimer.current) {
      clearInterval(countdownTimer.current)
      countdownTimer.current = null
    }
    setCountdown(null)
  }, [])

  const startCountdown = useCallback(() => {
    if (playingRef.current) return
    cancelCountdown()
    let n = 3
    setCountdown(n)
    countdownTimer.current = setInterval(() => {
      n -= 1
      if (n <= 0) {
        clearInterval(countdownTimer.current)
        countdownTimer.current = null
        setCountdown(null)
        setPlaying(true)
      } else {
        setCountdown(n)
      }
    }, 1000)
  }, [cancelCountdown, setPlaying])

  function jumpToToc(tocIdx) {
    const item = sectionElsRef.current.find(s => s.tocIdx === tocIdx)
    if (!item) return
    const rect = item.el.getBoundingClientRect()
    scrollYRef.current = Math.max(0, scrollYRef.current + rect.top - 44 - 32)
  }

  // Collect section elements after render
  useEffect(() => {
    if (!contentRef.current) return
    sectionElsRef.current = Array.from(
      contentRef.current.querySelectorAll('[data-toc-idx]')
    ).map(el => ({ el, tocIdx: +el.dataset.tocIdx }))
  }, [blocks])

  // Auto-scroll TOC panel to keep active item visible
  useEffect(() => {
    const el = tocItemRefs.current[activeToc]
    if (el && tocPanelRef.current) {
      const panel = tocPanelRef.current
      const elTop    = el.offsetTop
      const elBottom = elTop + el.offsetHeight
      if (elTop < panel.scrollTop)                       panel.scrollTop = elTop - 8
      else if (elBottom > panel.scrollTop + panel.clientHeight) panel.scrollTop = elBottom - panel.clientHeight + 8
    }
  }, [activeToc])

  // RAF scroll + active section tracking
  useEffect(() => {
    let raf
    const threshold = 44 + window.innerHeight * 0.35

    const tick = (ts) => {
      if (playingRef.current && contentRef.current) {
        if (lastTimeRef.current === null) lastTimeRef.current = ts
        const dt = ts - lastTimeRef.current
        lastTimeRef.current = ts

        scrollYRef.current += speedRef.current * (dt / 30)
        const maxScroll = contentRef.current.scrollHeight - window.innerHeight + 44
        if (scrollYRef.current > maxScroll) scrollYRef.current = maxScroll
      } else {
        lastTimeRef.current = null
      }

      if (contentRef.current) {
        contentRef.current.style.transform = `translateY(-${scrollYRef.current}px)`
      }

      // Determine active TOC item
      let next = 0
      for (const { el, tocIdx } of sectionElsRef.current) {
        if (el.getBoundingClientRect().top <= threshold) next = tocIdx
        else break
      }
      if (next !== activeTocRef.current) {
        activeTocRef.current = next
        setActiveToc(next)
      }

      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [adjustFont, adjustSpeed, cancelCountdown, reset, setPlaying, startCountdown])

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON') return
      switch (e.code) {
        case 'Space':
          e.preventDefault()
          if (countdownTimer.current) cancelCountdown()
          else setPlaying(!playingRef.current)
          break
        case 'ArrowRight': e.preventDefault(); adjustSpeed(+SPEED_STEP);        break
        case 'ArrowLeft':  e.preventDefault(); adjustSpeed(-SPEED_STEP);        break
        case 'ArrowUp':    e.preventDefault(); adjustFont(+FONT_STEP);          break
        case 'ArrowDown':  e.preventDefault(); adjustFont(-FONT_STEP);          break
        case 'KeyR':       reset();                                              break
        case 'KeyM':       setMirrored(v => !v);                                break
        case 'KeyF':       setShowFocusLine(v => !v);                           break
        case 'KeyT':       setShowToc(v => !v);                                 break
        case 'KeyC':       e.preventDefault(); startCountdown();                break
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [adjustFont, adjustSpeed, cancelCountdown, reset, setPlaying, startCountdown])

  // Manual scroll: wheel + touch
  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return

    function clamp(y) {
      if (!contentRef.current) return y
      const max = contentRef.current.scrollHeight - window.innerHeight + 44
      return Math.min(max, Math.max(0, y))
    }

    const onWheel = (e) => {
      e.preventDefault()
      scrollYRef.current = clamp(scrollYRef.current + e.deltaY)
    }

    let touchY = 0
    const onTouchStart = (e) => { touchY = e.touches[0].clientY }
    const onTouchMove  = (e) => {
      e.preventDefault()
      const dy = touchY - e.touches[0].clientY
      touchY = e.touches[0].clientY
      scrollYRef.current = clamp(scrollYRef.current + dy)
    }

    wrap.addEventListener('wheel',      onWheel,      { passive: false })
    wrap.addEventListener('touchstart', onTouchStart, { passive: true  })
    wrap.addEventListener('touchmove',  onTouchMove,  { passive: false })
    return () => {
      wrap.removeEventListener('wheel',      onWheel)
      wrap.removeEventListener('touchstart', onTouchStart)
      wrap.removeEventListener('touchmove',  onTouchMove)
    }
  }, [])

  const tocOffset = showToc ? TOC_W : 0

  return (
    <div className="tp-root">

      {/* ── TOC Sidebar ── */}
      {showToc && (
        <nav
          ref={tocPanelRef}
          className="tp-toc"
          style={{ width: TOC_W }}
        >
          {title && <div className="tp-toc-title">{title}</div>}
          {tocItems.map(({ tocIdx, text, type }) => (
            <button
              key={tocIdx}
              ref={el => { tocItemRefs.current[tocIdx] = el }}
              className={[
                'tp-toc-item',
                `tp-toc-item--${type}`,
                activeToc === tocIdx ? 'tp-toc-item--active' : '',
              ].join(' ')}
              onClick={() => jumpToToc(tocIdx)}
            >
              {text}
            </button>
          ))}
        </nav>
      )}

      {/* ── Controls bar ── */}
      <div className="tp-controls" style={{ left: tocOffset }}>
        <button className="ctrl-back" onClick={onBack}>← File</button>

        <button
          className={`ctrl-btn ${playing ? 'active' : ''}`}
          onClick={() => setPlaying(!playing)}
          title="Space"
        >
          {playing ? '⏸ Pause' : '▶ Play'}
        </button>

        <div className="ctrl-group">
          <span className="ctrl-label">Speed</span>
          <button className="ctrl-btn" onClick={() => adjustSpeed(-SPEED_STEP)}>−</button>
          <span className="ctrl-value">{speed.toFixed(1)}</span>
          <button className="ctrl-btn" onClick={() => adjustSpeed(+SPEED_STEP)}>+</button>
        </div>

        <div className="ctrl-group">
          <span className="ctrl-label">Size</span>
          <button className="ctrl-btn" onClick={() => adjustFont(-FONT_STEP)}>A−</button>
          <span className="ctrl-value">{fontSize.toFixed(1)}</span>
          <button className="ctrl-btn" onClick={() => adjustFont(+FONT_STEP)}>A+</button>
        </div>

        <button className="ctrl-btn" onClick={reset}>⏮</button>

        <button
          className={`ctrl-btn ${mirrored ? 'mirror-active' : ''}`}
          onClick={() => setMirrored(v => !v)}
          title="M"
        >⇔</button>

        <button
          className={`ctrl-btn ${showFocusLine ? 'active' : ''}`}
          onClick={() => setShowFocusLine(v => !v)}
          title="F"
        >◉</button>

        <button
          className={`ctrl-btn ${showToc ? 'active' : ''}`}
          onClick={() => setShowToc(v => !v)}
          title="T"
        >☰</button>

        <button
          className="ctrl-btn"
          onClick={startCountdown}
          title="C"
          disabled={!!countdown || playing}
        >⏱ {countdown ?? '3…'}</button>

        <span className="ctrl-filename">{filename}</span>
        <span className="ctrl-hints">Space · ←→ speed · ↑↓ size · C countdown · R · M · F · T</span>
      </div>

      {/* ── Countdown overlay ── */}
      {countdown !== null && (
        <div className="tp-countdown" onClick={cancelCountdown}>
          <span key={countdown} className="tp-countdown-num">{countdown}</span>
        </div>
      )}

      {/* ── Focus line ── */}
      {showFocusLine && (
        <div className="tp-focus-line" style={{ left: tocOffset }} />
      )}

      {/* ── Scroll area ── */}
      <div
        ref={wrapRef}
        className="tp-scroll-wrap"
        style={{ left: tocOffset }}
      >
        <div ref={contentRef} className={`tp-content ${mirrored ? 'mirrored' : ''}`}>
          {title && <div className="tp-doc-title">{title}</div>}

          {blocks.map((block, i) => (
            <Block
              key={i}
              block={block}
              fontSize={fontSize}
              tocIdx={blockTocMap[i]}
            />
          ))}

          <div className="tp-end-pad" />
        </div>
      </div>
    </div>
  )
}
