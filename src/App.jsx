import { useEffect, useRef, useState } from 'react'
import { memories } from './memories.js'
import { heroStickers } from './heroStickers.js'

const hasText = (value) => typeof value === 'string' && value.trim().length > 0
const memoryRotations = new Map(
  memories.map(({ id }) => [id, `${(Math.random() * 2 - 1).toFixed(2)}deg`]),
)
const COUNTDOWN_ENABLED = false // Set to false to preview the site before release.
const releaseAt = new Date('2026-12-08T00:00:00+07:00').getTime()

function getCountdown(now) {
  const secondsLeft = Math.max(0, Math.ceil((releaseAt - now) / 1000))
  return [
    { label: 'days', value: Math.floor(secondsLeft / 86400) },
    { label: 'hours', value: Math.floor((secondsLeft % 86400) / 3600) },
    { label: 'minutes', value: Math.floor((secondsLeft % 3600) / 60) },
    { label: 'seconds', value: secondsLeft % 60 },
  ]
}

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
      style={{ '--card-rotation': memoryRotations.get(memory.id) }}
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

function PhotoGallery({ memory, photos }) {
  const galleryRef = useRef(null)
  const [activeIndex, setActiveIndex] = useState(0)

  const scrollToPhoto = (index) => {
    const gallery = galleryRef.current
    if (!gallery) return
    gallery.scrollTo({ left: index * gallery.clientWidth, behavior: 'smooth' })
  }

  const handleScroll = (event) => {
    const gallery = event.currentTarget
    const nextIndex = Math.min(
      photos.length - 1,
      Math.max(0, Math.round(gallery.scrollLeft / gallery.clientWidth)),
    )
    setActiveIndex((currentIndex) => currentIndex === nextIndex ? currentIndex : nextIndex)
  }

  useEffect(() => {
    const videos = galleryRef.current?.querySelectorAll('video')
    videos?.forEach((video) => {
      if (Number(video.dataset.slideIndex) === activeIndex) {
        video.play().catch(() => {})
      } else {
        video.pause()
      }
    })
  }, [activeIndex])

  return (
    <div className="dialog-photo-frame">
      <div
        className="photo-gallery"
        ref={galleryRef}
        onScroll={handleScroll}
        role="region"
        aria-label={`${memory.name}'s photos`}
        tabIndex={0}
      >
        {photos.map((photo, index) => {
          const photoAlt = memory.photoAlts?.[index] || (index === 0 ? memory.photoAlt : '') || `${memory.name}, photo ${index + 1}`
          const isVideo = /\.mp4(?:$|[?#])/i.test(photo)

          return (
            <div className="photo-gallery-slide" key={`${photo}-${index}`}>
              {isVideo ? (
                <video
                  src={photo}
                  className="dialog-photo"
                  aria-label={photoAlt}
                  autoPlay={index === activeIndex}
                  muted
                  loop
                  playsInline
                  preload={index === activeIndex ? 'auto' : 'none'}
                  data-slide-index={index}
                />
              ) : (
                <img src={photo} alt={photoAlt} className="dialog-photo" />
              )}
            </div>
          )
        })}
      </div>
      {photos.length > 1 && (
        <div className="photo-gallery-controls">
          <button
            className="gallery-arrow"
            type="button"
            aria-label="Previous photo"
            disabled={activeIndex === 0}
            onClick={() => scrollToPhoto(Math.max(0, activeIndex - 1))}
          >
            ‹
          </button>
          <span className="gallery-status" aria-live="polite">{activeIndex + 1} / {photos.length} · swipe for more</span>
          <button
            className="gallery-arrow"
            type="button"
            aria-label="Next photo"
            disabled={activeIndex === photos.length - 1}
            onClick={() => scrollToPhoto(Math.min(photos.length - 1, activeIndex + 1))}
          >
            ›
          </button>
        </div>
      )}
    </div>
  )
}

function MemoryDialog({ memory, onClose, closeButtonRef, openerRef }) {
  const [playing, setPlaying] = useState(false)
  const [audioError, setAudioError] = useState(false)
  const audioRef = useRef(null)
  const dialogRef = useRef(null)
  const audioSource = hasText(memory.audio) ? memory.audio.trim() : ''
  const configuredPhotos = Array.isArray(memory.photos) ? memory.photos.filter(hasText) : []
  const photos = (configuredPhotos.length ? configuredPhotos : hasText(memory.photo) ? [memory.photo.trim()] : []).slice(0, 2)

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
        {photos.length ? (
          <PhotoGallery memory={memory} photos={photos} />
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

function CountdownScreen({ countdown }) {
  return (
    <main className="countdown-screen">
      <section className="countdown-card" aria-labelledby="countdown-title">
        <Heart className="countdown-heart" />
        <span className="eyebrow">a little something is on its way</span>
        <h1 id="countdown-title">Your surprise<br /><em>is almost here</em></h1>
        <p>The birthday notes open at midnight, Jakarta time.</p>
        <div className="countdown-clock" role="timer" aria-label="Time until the birthday surprise opens">
          {countdown.map(({ label, value }) => (
            <div className="countdown-unit" key={label}>
              <span className="countdown-value">{String(value).padStart(2, '0')}</span>
              <span className="countdown-label">{label}</span>
            </div>
          ))}
        </div>
        <span className="countdown-date">December 8 · 12:00 AM · Jakarta</span>
      </section>
    </main>
  )
}

export default function App() {
  const [selectedMemory, setSelectedMemory] = useState(null)
  const [now, setNow] = useState(() => Date.now())
  const closeButtonRef = useRef(null)
  const openerRef = useRef(null)
  const awaitingRelease = COUNTDOWN_ENABLED && now < releaseAt

  useEffect(() => {
    if (!awaitingRelease) return undefined
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [awaitingRelease])

  const openMemory = (memory, opener) => {
    openerRef.current = opener
    setSelectedMemory(memory)
  }

  const closeMemory = () => setSelectedMemory(null)

  if (awaitingRelease) {
    return <CountdownScreen countdown={getCountdown(now)} />
  }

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
        {heroStickers.slice(0, 16).map((sticker, index) => (
          <figure className="hero-sticker" key={sticker.id}>
            <img src={sticker.src} alt="" />
            {index === 0 && <span className="sticker-heart" aria-hidden="true">♥</span>}
            {index === 2 && <span className="sticker-star" aria-hidden="true">✦</span>}
          </figure>
        ))}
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
