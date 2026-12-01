import { useEffect, useRef, useState } from 'react'
import { memories } from './memories.js'

const hasText = (value) => typeof value === 'string' && value.trim().length > 0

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
      aria-label={`Read a birthday note from ${memory.name}`}
      type="button"
    >
      <span className="card-sticker-wrap">
        <img
          src={memory.sticker}
          alt=""
          className="card-sticker"
          style={{ '--photo-rotation': memory.rotation }}
        />
        <span className="card-heart" aria-hidden="true"><Heart /></span>
      </span>
      <span className="card-copy">
        <span className="card-title">{memory.name}</span>
        <span className="card-hint">their note is inside <span aria-hidden="true">↗</span></span>
      </span>
    </button>
  )
}

function MemoryDialog({ memory, onClose, closeButtonRef, openerRef }) {
  const [playing, setPlaying] = useState(false)
  const [audioError, setAudioError] = useState(false)
  const audioRef = useRef(null)
  const dialogRef = useRef(null)
  const audioSource = hasText(memory.audio) ? memory.audio.trim() : ''

  useEffect(() => {
    const audio = audioSource ? new Audio(audioSource) : null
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
  }, [memory, audioSource, onClose, closeButtonRef, openerRef])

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
        aria-labelledby={hasText(memory.popupTitle) ? 'memory-dialog-title' : undefined}
        aria-label={hasText(memory.popupTitle) ? undefined : `Birthday note from ${memory.name}`}
        ref={dialogRef}
      >
        <button className="dialog-close" ref={closeButtonRef} onClick={onClose} aria-label="Close memory" type="button">
          <span aria-hidden="true">×</span>
        </button>
        {memory.photo ? (
          <div className="dialog-photo-frame">
            <img src={memory.photo} alt={memory.photoAlt} className="dialog-photo" />
          </div>
        ) : (
          <div className="dialog-sticker-stage">
            <span className="dialog-sticker-blob" aria-hidden="true" />
            <img src={memory.sticker} alt={memory.stickerAlt} className="dialog-sticker" />
          </div>
        )}
        <div className="dialog-copy">
          <span className="eyebrow"><Heart className="inline-heart" /> a birthday note from {memory.name}</span>
          {hasText(memory.popupTitle) && <h2 id="memory-dialog-title">{memory.popupTitle.trim()}</h2>}
          {hasText(memory.wish) && <p>{memory.wish.trim()}</p>}
          {audioSource && (
            <div className="audio-area">
              <button className="audio-button" onClick={toggleAudio} type="button" aria-label={playing ? 'Pause audio' : 'Play audio'}>
                <span className="audio-icon"><PlayIcon playing={playing} /></span>
                <span>{playing ? 'Playing for you' : `${memory.name} recorded a little something`}</span>
              </button>
            {audioError && <p className="audio-error" role="status">This recording couldn’t be played. Check the audio file path.</p>}
            </div>
          )}
          {hasText(memory.popupSignoff) && (
            <span className="dialog-signoff">{memory.popupSignoff.trim()} <Heart className="signoff-heart" /></span>
          )}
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
          <span>your birthday crew</span>
        </a>
        <span className="header-note">a tiny surprise from all of us</span>
      </header>

      <section className="hero page-shell" id="top" aria-labelledby="page-title">
        <span className="hero-sparkle sparkle-one" aria-hidden="true">✳</span>
        <span className="hero-sparkle sparkle-two" aria-hidden="true">✦</span>
        <span className="hero-sparkle sparkle-three" aria-hidden="true">✳</span>
        <figure className="hero-sticker sticker-one"><img src="/stickers/julian-cutout.png" alt="" /><span className="sticker-heart">♥</span></figure>
        <figure className="hero-sticker sticker-two"><img src="/stickers/person-02.svg" alt="" /></figure>
        <figure className="hero-sticker sticker-three"><img src="/stickers/person-03.svg" alt="" /><span className="sticker-star">✦</span></figure>
        <figure className="hero-sticker sticker-four"><img src="/stickers/person-04.svg" alt="" /></figure>
        <figure className="hero-sticker sticker-five"><img src="/stickers/person-05.svg" alt="" /></figure>
        <figure className="hero-sticker sticker-six"><img src="/stickers/person-06.svg" alt="" /></figure>
        <div className="hero-content">
          <span className="hero-kicker"><span /> a little surprise from all of us <span /></span>
          <h1 id="page-title">Happy<br /><em>Birthday!</em></h1>
          <p className="hero-description">A few birthday notes from the people who love you most.</p>
          <a className="hero-link" href="#memories">Come take a look <span aria-hidden="true">↓</span></a>
        </div>
        <span className="hero-caption">you are so loved ♡</span>
      </section>

      <section className="memories-section page-shell" id="memories" aria-labelledby="memories-title">
        <div className="section-heading">
          <div>
            <span className="eyebrow section-eyebrow">from your favorite people</span>
            <h2 id="memories-title">Notes from your people</h2>
          </div>
          <p>Tap a face to read their note<br className="desktop-break" /> (and maybe hear their voice)</p>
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
        <span>with love, from all of us</span>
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
