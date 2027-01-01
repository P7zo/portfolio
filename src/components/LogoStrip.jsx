import { useEffect, useRef, useState } from 'react'
import { useLang } from '../context/LanguageContext.jsx'
import Reveal from './Reveal.jsx'

export default function LogoStrip({ projects, onOpen, onLogoError }) {
  const { lang } = useLang()
  const ar = lang === 'ar'
  const rail = useRef(null)
  const drag = useRef(null)
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [hover, setHover] = useState(false)
  const [visible, setVisible] = useState(false)
  const direction = useRef(1)

  useEffect(() => {
    const element = rail.current
    element.scrollLeft = (element.scrollWidth - element.clientWidth) / 2
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(element)
    return () => observer.disconnect()
  }, [projects.length])

  useEffect(() => {
    if (!visible || !playing || hover) return
    const element = rail.current
    let position = element.scrollLeft
    let last = performance.now()
    let request
    function tick(now) {
      const end = element.scrollWidth - element.clientWidth
      position += direction.current * Math.min(now - last, 50) * 0.034
      last = now
      if (position >= end || position <= 0) {
        direction.current = position >= end ? -1 : 1
        position = Math.max(0, Math.min(position, end))
      }
      element.scrollLeft = position
      request = requestAnimationFrame(tick)
    }
    request = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(request)
  }, [visible, playing, hover])

  function move(event) {
    const start = drag.current
    if (!start || !event.buttons || event.pointerType === 'touch') return
    const distance = event.clientX - start.x
    if (Math.abs(distance) < 5 && !start.moved) return
    start.moved = true
    rail.current.setPointerCapture(event.pointerId)
    rail.current.scrollLeft = start.left - distance
  }

  return (
    <Reveal className="other-work">
      <h3>{ar ? 'أعمال أخرى' : 'More work'}</h3>
      <nav className="logo-strip" aria-label={ar ? 'مشاريع الجهات والشركات' : 'Client projects'}>
        <div ref={rail} className="logo-strip__rail" dir="ltr"
          onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
          onPointerDown={event => {
            setPlaying(false)
            drag.current = { x: event.clientX, left: rail.current.scrollLeft, moved: false }
          }}
          onPointerMove={move}
          onPointerCancel={() => { drag.current = null }}
          onFocus={() => setPlaying(false)}
          onWheel={() => setPlaying(false)}
        >
          {projects.map(project => (
            <a key={project.id} href={'#project-' + project.id} title={project[lang].client} draggable="false"
              onClick={event => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
                event.preventDefault()
                if (!event.detail || !drag.current?.moved) onOpen(project.id)
              }}>
              <img src={project.logo} draggable="false" alt={project[lang].client} loading="lazy" onError={() => onLogoError(project.id)} />
            </a>
          ))}
        </div>
        <button onClick={() => setPlaying(!playing)}
          aria-label={playing ? (ar ? 'إيقاف الشريط' : 'Pause logos') : (ar ? 'تحريك الشريط' : 'Play logos')}>
          {playing ? 'Ⅱ' : '▶'}
        </button>
      </nav>
    </Reveal>
  )
}
