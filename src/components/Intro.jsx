import { useState } from 'react'
import { useContent } from '../context/ContentContext.jsx'
import { useLang } from '../context/LanguageContext.jsx'

export default function Intro() {
  const { data } = useContent()
  const { t } = useLang()
  const [show, setShow] = useState(() =>
    (!location.hash || location.hash === '#home') && !matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  if (!show) return null

  return (
    <div
      aria-hidden="true"
      className="intro"
      onAnimationEnd={event => {
        if (event.target === event.currentTarget) setShow(false)
      }}
    >
      <strong dir="ltr">{data.content.en.hero.name}</strong>
      <span>{t.hero.title}</span>
    </div>
  )
}
