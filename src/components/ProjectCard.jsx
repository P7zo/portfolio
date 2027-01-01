import { useEffect, useRef, useState } from 'react'
import { useLang } from '../context/LanguageContext.jsx'
import { useImageColor, rgba } from '../hooks/useImageColor.js'
import Reveal from './Reveal.jsx'

export default function ProjectCard({ project, index, onOpen, paused }) {
  const { t, lang } = useLang()
  const pt = project[lang]
  const [failed, setFailed] = useState([])
  const [frame, setFrame] = useState(0)
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [visible, setVisible] = useState(false)
  const card = useRef(null)
  const images = project.images.filter(src => src && !failed.includes(src))
  const current = frame < images.length ? frame : 0
  const color = useImageColor(images[current])
  const ar = lang === 'ar'

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(card.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (paused || !visible || !playing || images.length < 2) return
    const timer = setTimeout(() => setFrame((current + 1) % images.length), 4300)
    return () => clearTimeout(timer)
  }, [paused, visible, playing, images.length, current])

  return (
    <Reveal as="article" className="featured-work" delay={(index % 2) * 90}>
      <div ref={card} className="pc" style={{ '--pc-tint': rgba(color, 0.32), '--pc-border': rgba(color, 0.65) }}>
        {images.length > 0 && (
          <div className="pc__cover">
            {images.map((src, i) => (
              <img key={src} className={i === current ? 'current' : ''} src={src} alt="" loading="lazy"
                onError={() => setFailed(previous => [...previous, src])} />
            ))}
            {images.length > 1 && (
              <div className="frames">
                <button onClick={() => setPlaying(!playing)}
                  aria-label={playing ? (ar ? 'إيقاف العرض' : 'Pause slideshow') : (ar ? 'تشغيل العرض' : 'Play slideshow')}>
                  {playing ? 'Ⅱ' : '▶'}
                </button>
                {images.map((src, i) => (
                  <button key={src} aria-pressed={i === current} aria-label={(ar ? 'صورة ' : 'Photo ') + (i + 1)}
                    onClick={() => { setPlaying(false); setFrame(i) }} />
                ))}
              </div>
            )}
          </div>
        )}
        <div className="pc__body">
          {project.logo && !failed.includes(project.logo) && (
            <span className="pc__logo">
              <img src={project.logo} alt="" loading="lazy" onError={() => setFailed(previous => [...previous, project.logo])} />
            </span>
          )}
          <p className="pc__role">{pt.role}</p>
          <h3 className="pc__name">{pt.client}</h3>
          <p className="pc__summary">{pt.summary}</p>
          <a className="pc__more" href={'#project-' + project.id} onClick={event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
            event.preventDefault()
            onOpen(project.id)
          }}>
            {t.experience.moreLabel} <span aria-hidden="true">{ar ? '←' : '→'}</span>
          </a>
        </div>
      </div>
    </Reveal>
  )
}
