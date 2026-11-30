import { useEffect, useRef, useState } from 'react'
import { memories } from './memories.js'

function Heart({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M12 21s-8.2-4.9-10.2-10C.2 7 2.4 3.6 6 3.6c2.2 0 3.8 1.2 4.7 2.8.7-1.6 2.5-2.8 4.7-2.8 3.6 0 5.8 3.4 4.2 7.4C17.5 16.1 12 21 12 21Z" />
    </svg>
  )
}

function PlayIcon({ playing }) {
  return playing ? (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <rect x="6" y="4" width="4" height="16" rx="1" />
      <rect x="14" y="4" width="4" height="16" rx="1" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M7.2 4.8c-.8-.5-1.8.1-1.8 1v12.4c0 .9 1 1.5 1.8 1l10-6.2a1.2 1.2 0 0 0 0-2L7.2 4.8Z" />
    </svg>
  )
}

function MemoryCard({ memory, onOpen }) {
  return (
    <button
      className="memory-card group text-left"
      onClick={(event) => onOpen(memory, event.currentTarget)}
      aria-label={`Open memory: ${memory.title}`}
      type="button"
    >
      <span className="card-photo-wrap">
        <img
          src={memory.image}
          alt=""
          className="card-photo"
          style={{ '--photo-rotation': memory.rotation }}
        />
        <span className="card-heart" aria-hidden="true"><Heart /></span>
      </span>
      <span className="card-copy">
        <span className="card-title">{memory.title}</span>
        <span className="card-hint">A little note for you <span aria-hidden="true">↗</span></span>
      </span>
    </button>
  )
}

function MemoryDialog({ memory, onClose, closeButtonRef, openerRef }) {
  const [playing, setPlaying] = useState(false)
  const [audioError, setAudioError] = useState(false)
  const audioRef = useRef(null)
  const dialogRef = useRef(null)

  useEffect(() => {
    const audio = memory.audio ? new Audio(memory.audio) : null
    audioRef.current = audio
    if (audio) {
      audio.preload = 'none'
      audio.addEventListener('ended', () => setPlaying(false))
      audio.addEventListener('error', () => {
        setPlaying(false)
        setAudioError(true)
      })
    }

    closeButtonRef.current?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
      if (event.key === 'Tab') {
        const focusable = dialogRef.current?.querySelectorAll(
          'button:not(:disabled), [href], audio[controls], [tabindex]:not([tabindex="-1"])',
        )
        if (!focusable?.length) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    document.body.classList.add('dialog-open')

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.classList.remove('dialog-open')
      if (audio) {
        audio.pause()
        audio.currentTime = 0
      }
      audioRef.current = null
      openerRef.current?.focus()
    }
  }, [memory, onClose, closeButtonRef, openerRef])

  const toggleAudio = async () => {
    const audio = audioRef.current
    if (!audio) return
    setAudioError(false)
    if (audio.paused) {
      try {
        await audio.play()
        setPlaying(true)
      } catch {
        setAudioError(true)
        setPlaying(false)
      }
    } else {
      audio.pause()
      setPlaying(false)
    }
  }

  return (
    <div
      className="dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="memory-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="memory-dialog-title"
        ref={dialogRef}
      >
        <button className="dialog-close" ref={closeButtonRef} onClick={onClose} aria-label="Close memory" type="button">
          <span aria-hidden="true">×</span>
        </button>
        <div className="dialog-image-frame">
          <img src={memory.image} alt={memory.alt} className="dialog-image" />
          <span className="tape tape-dialog" aria-hidden="true" />
        </div>
        <div className="dialog-copy">
          <span className="eyebrow"><Heart className="inline-heart" /> a little note for you</span>
          <h2 id="memory-dialog-title">{memory.title}</h2>
          <p>{memory.wish}</p>
          <div className="audio-area">
            {memory.audio ? (
              <button className="audio-button" onClick={toggleAudio} type="button" aria-label={playing ? 'Pause audio' : 'Play audio'}>
                <span className="audio-icon"><PlayIcon playing={playing} /></span>
                <span>{playing ? 'Playing for you' : 'A little something to listen to'}</span>
              </button>
            ) : (
              <button className="audio-button audio-button-disabled" type="button" disabled aria-label="Audio will be added later">
                <span className="audio-icon"><PlayIcon playing={false} /></span>
                <span>Your voice note goes here</span>
              </button>
            )}
            {audioError && <p className="audio-error" role="status">This recording couldn’t be played. Check the audio file path.</p>}
          </div>
          <span className="dialog-signoff">all my love, always <Heart className="signoff-heart" /></span>
        </div>
      </section>
    </div>
  )
}

export default function App() {
  const [selectedMemory, setSelectedMemory] = useState(null)
  const closeButtonRef = useRef(null)
  const openerRef = useRef(null)

  const openMemory = (memory, opener) => {
    openerRef.current = opener
    setSelectedMemory(memory)
  }

  const closeMemory = () => setSelectedMemory(null)

  return (
    <main className="min-h-screen overflow-hidden">
      <header className="site-header page-shell">
        <a className="brand" href="#top" aria-label="Back to top">
          <Heart className="brand-heart" />
          <span>just us things</span>
        </a>
        <span className="header-note">a tiny scrapbook made with love</span>
      </header>

      <section className="hero page-shell" id="top" aria-labelledby="page-title">
        <span className="hero-sparkle sparkle-one" aria-hidden="true">✳</span>
        <span className="hero-sparkle sparkle-two" aria-hidden="true">✦</span>
        <span className="hero-sparkle sparkle-three" aria-hidden="true">✳</span>
        <figure className="hero-sticker sticker-one"><img src="/images/memory-01.svg" alt="" /><span className="sticker-heart">♥</span></figure>
        <figure className="hero-sticker sticker-two"><img src="/images/memory-03.svg" alt="" /></figure>
        <figure className="hero-sticker sticker-three"><img src="/images/memory-05.svg" alt="" /><span className="sticker-star">✦</span></figure>
        <figure className="hero-sticker sticker-four"><img src="/images/memory-02.svg" alt="" /></figure>
        <div className="hero-content">
          <span className="hero-kicker"><span /> today is all about you <span /></span>
          <h1 id="page-title">Happy Birthday,<br /><em>my love!</em></h1>
          <p className="hero-description">A few favorite little moments with my favorite person.</p>
          <a className="hero-link" href="#memories">Come take a look <span aria-hidden="true">↓</span></a>
        </div>
        <span className="hero-caption">my favorite human ♡</span>
      </section>

      <section className="memories-section page-shell" id="memories" aria-labelledby="memories-title">
        <div className="section-heading">
          <div>
            <span className="eyebrow section-eyebrow">little things, big love</span>
            <h2 id="memories-title">Our favorite moments</h2>
          </div>
          <p>Tap a picture for a note<br className="desktop-break" /> (and maybe a little surprise)</p>
        </div>
        <div className="memory-grid">
          {memories.map((memory) => (
            <MemoryCard key={memory.id} memory={memory} onOpen={openMemory} />
          ))}
        </div>
      </section>

      <footer className="site-footer page-shell">
        <Heart className="footer-heart" />
        <p>Here’s to you, today and every day.</p>
        <span>made with all my love</span>
      </footer>

      {selectedMemory && (
        <MemoryDialog
          memory={selectedMemory}
          onClose={closeMemory}
          closeButtonRef={closeButtonRef}
          openerRef={openerRef}
        />
      )}
    </main>
  )
}
