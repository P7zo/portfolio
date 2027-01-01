import { isFeatured } from '../data/projectPlacement.js'
import LogoStrip from './LogoStrip.jsx'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLang } from '../context/LanguageContext.jsx'
import { useContent } from '../context/ContentContext.jsx'
import Reveal from './Reveal.jsx'
import ProjectCard from './ProjectCard.jsx'
import ProjectModal from './ProjectModal.jsx'

export default function Experience() {
  const { t } = useLang()
  const { data } = useContent()
  const visibleProjects = useMemo(
    () => data.projects.filter((p) => !p.hidden),
    [data.projects],
  )
  const [activeId, setActiveId] = useState(null)

  const [missingLogos, setMissingLogos] = useState([])
  const featured = []
  const secondary = []
  for (const project of visibleProjects) {
    if (isFeatured(project) || !project.logo || missingLogos.includes(project.id)) {
      featured.push(project)
    } else {
      secondary.push(project)
    }
  }

  const idFromHash = useCallback(() => {
    const m = /^#project-(.+)$/.exec(window.location.hash)
    if (!m) return null
    const id = m[1]
    return visibleProjects.some((p) => p.id === id) ? id : null
  }, [visibleProjects])

  // Open the matching project when the URL points at one (deep link / back-fwd).
  useEffect(() => {
    const sync = () => setActiveId(idFromHash())
    sync()
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
    }
  }, [idFromHash])

  const open = useCallback((id) => {
    if (window.location.hash !== `#project-${id}`) {
      window.history.pushState(null, '', `#project-${id}`)
    }
    setActiveId(id)
  }, [])

  const close = useCallback(() => {
    setActiveId(null)
    if (/^#project-/.test(window.location.hash)) {
      window.history.pushState(null, '', '#experience')
    }
  }, [])

  const active = visibleProjects.find((p) => p.id === activeId) || null

  return (
    <section id="experience" className="section experience">
      <div className="container">
        <Reveal className="section__head">
          <span className="kicker">{t.experience.kicker}</span>
          <h2 className="section__title">{t.experience.title}</h2>
        </Reveal>

        <div className="pc-grid">
          {featured.map((project, i) => (
            <ProjectCard key={project.id} project={project} index={i} onOpen={open} paused={Boolean(active)} />
          ))}
        </div>
        {secondary.length > 0 && (
          <LogoStrip
            projects={secondary}
            onOpen={open}
            onLogoError={id => setMissingLogos(previous => [...previous, id])}
          />
        )}
      </div>

      {active && <ProjectModal project={active} onClose={close} />}
    </section>
  )
}
