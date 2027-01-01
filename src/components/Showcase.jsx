import { useEffect, useRef, useState } from 'react'
import Reveal from './Reveal'
import Icon from './Icon'

function Frame({ item, ui, open, index, paused }) {
  const video = useRef()
  const pictures = [...new Set([item.cover, ...item.images].filter(Boolean))]
  const [frame, setFrame] = useState(0)
  const cover = pictures[frame] || pictures[0]
  useEffect(() => {
    if (paused || pictures.length < 2 || item.preview || item.video || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(() => setFrame(n => (n + 1) % pictures.length), 4500)
    return () => clearInterval(timer)
  }, [pictures.length, paused, item.preview, item.video])
  const [playing, setPlaying] = useState(false)
  const source = item.preview || item.video
  useEffect(() => {
    const clip = video.current
    if (!clip || paused || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= .55) {
        clip.currentTime = 0
        clip.play().catch(() => {})
      } else clip.pause()
    }, { threshold: .55 })
    observer.observe(clip)
    return () => { observer.disconnect(); clip.pause() }
  }, [source, paused])
  return <Reveal as="article" delay={(index % 2) * 90}>
    <button className="shot" onClick={() => open(index)}>
      <span className="art">
        {cover && <img className="spill" key={cover} src={cover} alt="" loading="lazy" />}
      <span className="screen">
        {pictures.map(src => <img key={src} src={src} style={{opacity:src === cover ? 1 : 0}} alt="" loading="lazy" />)}
        {!cover && <span className="slate">{item.client || item.title}</span>}
        {source && <video ref={video} className={playing ? 'playing' : ''} muted playsInline preload="none"
          src={source} onPlaying={() => setPlaying(true)} onError={() => setPlaying(false)}
          onTimeUpdate={e => { if (e.currentTarget.currentTime >= 5) e.currentTarget.pause() }} />}
        {item.video && <span className="play-mark"><Icon name="play" /></span>}
        <span aria-hidden="true" className="view">{ui.hover}</span>
      </span>
      </span>
      <span className="caption">
      <span className="credit">{(cover || source) && <>{item.client} <i/></>} {item.category}</span>
      <strong>{item.title}</strong>
      <span className="action">{item.button} <Icon name={item.video ? 'play' : 'left'} /></span>
      </span>
    </button>
  </Reveal>
}

function Details({ item, ui, close, next }) {
  const ref = useRef()
  const [ended, setEnded] = useState(false)
  const [started, setStarted] = useState(false)
  const player = useRef()
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    dialog.scrollTop = 0
    const film = player.current
    if (film && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      film.play().catch(error => {
        if (error.name !== 'NotAllowedError' || !dialog.open) return
        film.muted = true
        film.play().catch(() => {})
      })
    }
    return () => { film?.pause(); dialog.close() }
  }, [])
  return <dialog ref={ref} className="detail" aria-labelledby="detail-title" onCancel={close}
    onClick={event => { if (event.target === event.currentTarget) close() }}>
    <div>
      <button className="action return" onClick={close}><Icon name="close" />{ui.back}</button>
      {item.video && <>
        {!started && <button className="action" onClick={() => player.current.play().catch(() => {})}><Icon name="play" />{ui.play}</button>}
        <video ref={player} src={item.video} poster={item.cover || undefined} controls playsInline preload="metadata"
          onPlay={() => { setStarted(true); setEnded(false) }} onEnded={() => setEnded(true)} />
        {ended && <strong role="status">{ui.ended}</strong>}
      </>}
      <h2 id="detail-title">{item.title}</h2>
      <p>{[item.client,item.category].filter(Boolean).join(' · ')}</p>
      {item.body && <><h3>{ui.story}</h3><p>{item.body}</p></>}
      {item.role && <><h3>{ui.role}</h3><p>{item.role}</p></>}
      {(item.images.length > 0 || (!item.video && item.cover)) && <h3>{ui.results}</h3>}

      {Array.from(new Set([!item.video && item.cover, ...item.images].filter(Boolean))).map((src, i) =>
        <img key={src} src={src} loading="lazy" alt={item.title + ' — ' + (i + 1)} />)}
      {next && <button className="pill" onClick={next}>{ui.next}<Icon name="left" /></button>}
    </div>
  </dialog>
}

export function Work({ block, items, ui, contact }) {
  const [index, setIndex] = useState(null)
  return <>
    <Reveal><h2>{block.title}</h2><p>{block.body}</p></Reveal>
    <div className="duo">{items.map((item,i) =>
      <Frame key={item.id} item={item} ui={ui} index={i} open={setIndex} paused={index !== null} />)}</div>
    {items[index] && <Details key={items[index].id} item={items[index]} ui={ui}
      close={() => setIndex(null)} next={items.length > 1 ? () => setIndex((index + 1) % items.length) : null} />}
    <Reveal className="outro"><strong>{block.end}</strong>
      {contact && <a className="action" href="#contact">{block.button}<Icon name="left" /></a>}
    </Reveal>
  </>
}

export function Clients({ logos, block }) {
  const [failed, setFailed] = useState([])
  const visible = logos.filter(x => !failed.includes(x.logo))
  if (!visible.length) return null
  return <div className="ribbon" role="region" aria-label={block.title}>
    <div className="track">
      {[0,1].map(copy => <div key={copy} aria-hidden={!!copy}>
        {visible.map(({name, logo},i) =>
          <span className="brand" key={logo+i}>
            <img src={logo} alt={name} loading="lazy" draggable="false"
              onError={() => setFailed(prev => [...prev,logo])} />
          </span>)}
      </div>)}
    </div>
  </div>
}
