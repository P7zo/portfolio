import { useEffect, useRef } from 'react'
import { useLang } from '../context/LanguageContext.jsx'
import { useContent } from '../context/ContentContext.jsx'
import Reveal from './Reveal.jsx'

export default function About() {
  const { t } = useLang()
  const { data } = useContent()
  const { about, skills, experience } = t
  const skillPanel = useRef(null)

  useEffect(() => {
    function openSkills() {
      if (location.hash === '#skills') skillPanel.current.open = true
    }
    openSkills()
    window.addEventListener('hashchange', openSkills)
    return () => window.removeEventListener('hashchange', openSkills)
  }, [])

  return (
    <section id="about" className="section about">
      <div className="container about__grid">
        <Reveal className="about__portrait">
          <img loading="lazy" src={data.heroImage} alt="" />
        </Reveal>
        <Reveal className="about__story">
          <h2 className="section__title">{about.title}</h2>
          <p className="about__body">{about.body}</p>
          <p className="about__job">{experience.currentRole} · {experience.currentCompany}</p>
          <details>
            <summary>{about.educationLabel}</summary>
            <p>{about.education}<br />{about.university}</p>
          </details>
          <details id="skills" ref={skillPanel}>
            <summary>{skills.title}</summary>
            <ul>{skills.items.map(item => <li key={item}>{item}</li>)}</ul>
          </details>
        </Reveal>
      </div>
    </section>
  )
}
