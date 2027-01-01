import { displayProjects } from './data/display'
import { localize } from './data/site'
import { useEffect, useMemo, useState } from 'react'
import { ContentProvider, useContent } from './context/ContentContext'
import { useTheme } from './hooks/useTheme'
import ThemeStyle from './components/ThemeStyle'
import Reveal from './components/Reveal'
import Icon from './components/Icon'
import { Clients, Work } from './components/Showcase'
import './story.css'

function Header({ sections, ui, lang, switchLanguage }) {
  const { theme, toggleTheme } = useTheme()
  const [menu, setMenu] = useState(false)
  const [active, setActive] = useState(sections[0]?.id)
  useEffect(() => {
    const nodes = sections.map(s => document.getElementById(s.id)).filter(Boolean)
    function update() {
      const current = nodes.filter(el => el.getBoundingClientRect().top <= innerHeight * .4).at(-1)
      setActive(current?.id || nodes[0]?.id)
    }
    function escape(e) { if (e.key === 'Escape') setMenu(false) }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('keydown', escape)
    }
  }, [sections])
  const title = theme === 'dark' ? ui.light : ui.dark
  return <header className="mast" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false) }}>
    <div className="wrap">
      <button className="round menu" aria-expanded={menu} aria-controls="links" aria-label={lang === 'ar' ? 'القائمة الرئيسية' : 'Menu'} onClick={() => setMenu(!menu)}>
        <Icon name={menu ? 'close' : 'menu'} />
      </button>
      <nav id="links" className={menu ? 'opened' : ''}>
        {sections.map(({ id, label }) => <a key={id} href={'#' + id}
          title={id === 'about' ? ui.about : id === 'work' ? ui.browse : undefined}
          aria-current={active === id ? 'location' : undefined} onClick={() => setMenu(false)}>{label}</a>)}
      </nav>
      <button className="language" onClick={switchLanguage} lang={lang === 'ar' ? 'en' : 'ar'}>{lang === 'ar' ? 'EN' : 'عربي'}</button>
      <button className="round" title={title} aria-label={title} onClick={toggleTheme}>
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
      </button>
    </div>
  </header>
}

function Hero({ block, image, alt, has, ui }) {
  const [role, ...rest] = block.role.split('،')
  return <div className="opening">
    <div>
      <span className="place"><Icon name="pin" />{block.place}</span>
      <h1>{block.name}</h1>
      <p className="identity"><b>{role}</b>{rest.length ? '،' + rest.join('،') : ''}</p>
      <p className="behind">{block.title}<br /><strong>{block.second}</strong></p>
      <p>{block.body}</p>
      <div className="actions">
        {has('work') && <a className="pill" title={ui.browse} href="#work">{block.work}<Icon name="left" /></a>}
        {has('contact') && <a className="pill outline" href="#contact">{block.contact}</a>}
      </div>
    </div>
    <div className="portrait">
      <img src={image === '/images/hero/awadh.png' ? '/images/hero/portrait.webp' : image} alt={alt} fetchPriority="high" />
      {has('about') && <a href="#about" className="round" title={ui.about} aria-label={ui.about}><Icon name="down" /></a>}
    </div>
  </div>
}

function Stamp({ text }) {
  return text.split(/(اعتمدنا|Approved)/).map((word,i) => ['اعتمدنا','Approved'].includes(word) ? <em key={i}>{word}</em> : word)
}

function Process({ block }) {
  const [active, setActive] = useState(0)
  useEffect(() => {
    const steps = Array.from(document.querySelectorAll('#process article'))
    const update = () => setActive(Math.max(0,steps.filter(el => el.getBoundingClientRect().top < innerHeight * .58).length - 1))
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [block])
  return <div className="split">
    <Reveal><h2>{block.title}</h2></Reveal>
    <div className="timeline">
      {block.items.map((step,i) => <Reveal as="article" key={i} className={active === i ? 'lit' : ''}>
        <h3><Stamp text={step.title} /></h3><p>{step.body}</p>
      </Reveal>)}
      <strong>{block.end}</strong>
    </div>
  </div>
}

function Contact({ block, info }) {
  const urls = [
    ['whatsapp', info.whatsapp || 'https://wa.me/' + info.phone.replace(/\D/g,''), 'whatsapp'],
    ['email', 'mailto:' + info.email, 'mail'],
    ['linkedin', info.linkedin, 'linkedin']
  ]
  return <Reveal>
    <h2>{block.title}</h2>
    <p>{block.body}</p>
    <div className="social">{urls.filter(([,href]) => /^(https:\/\/|mailto:).+/.test(href)).map(([key,href,icon]) =>
      <a key={key} href={href} aria-label={block[key]} className="round" target={key === 'email' ? undefined : '_blank'} rel="noreferrer"><Icon name={icon} /></a>)}</div>
  </Reveal>
}

function Page() {
  const { data } = useContent()
  const { heroImage, contactInfo } = data
  const [lang, setLang] = useState(() => /^en/i.test(navigator.language) ? 'en' : 'ar')
  const site = useMemo(() => localize(data.site, lang), [data.site, lang])
  const [intro, setIntro] = useState(() => location.pathname === '/' && !location.hash && !matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])
  useEffect(() => {
    if (!intro) return
    const dismiss = () => setIntro(false)
    const events = ['pointerdown', 'keydown', 'wheel']
    events.forEach(event => window.addEventListener(event, dismiss, { once:true, passive:true }))
    const timer = setTimeout(dismiss, 3300)
    return () => {
      clearTimeout(timer)
      events.forEach(event => window.removeEventListener(event, dismiss))
    }
  }, [intro])
  const { ui, footer, error } = site
  const [notice, setNotice] = useState('')
  const [cvReady, setCvReady] = useState(false)
  useEffect(() => {
    if (!site.cv) return
    const controller = new AbortController()
    fetch(site.cv, { method: 'HEAD', signal: controller.signal })
      .then(r => setCvReady(r.ok && r.headers.get('content-type')?.startsWith('application/pdf')))
      .catch(() => {})
    return () => controller.abort()
  }, [site.cv])
  useEffect(() => {
    const title = () => { document.title = document.hidden ? ui.away : site.seo.title }
    title()
    document.addEventListener('visibilitychange', title)
    return () => {
      document.removeEventListener('visibilitychange', title)
    }
  }, [lang, data])
  useEffect(() => {
    const timer = setTimeout(() => setNotice(''), 4800)
    return () => clearTimeout(timer)
  }, [notice])
  if (location.pathname !== '/') return <main className="missing wrap">
    <h1>{error.title}</h1><h2>{error.second}</h2><p>{error.body}</p><a href="/" className="pill">{error.button}</a>
  </main>
  const { featured, ribbon } = displayProjects(site)
  const sections = site.sections.filter(s => !s.hidden && (s.id !== 'clients' || ribbon.length)
    && (s.id !== 'work' || featured.length))
  const has = id => sections.some(s => s.id === id)
  const cv = label => cvReady && site.cv && <a className="pill" href={site.cv} download="Awadh-Almutairi.pdf"
    onClick={async e => {
      e.preventDefault()
      try {
        const response = await fetch(site.cv)
        if (!response.ok || !response.headers.get('content-type')?.startsWith('application/pdf')) return
        const link = document.createElement('a')
        link.href = URL.createObjectURL(await response.blob())
        link.download = 'Awadh-Almutairi.pdf'
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 30000)
        setNotice(ui.download)
      } catch { /* Only show confirmation after the document was retrieved. */ }
    }}>{label}<Icon name="download" /></a>
  function render(id) {
    const b = site[id]
    switch (id) {
      case 'home': return <Hero block={b} image={heroImage} alt={footer.name} ui={ui} has={has} />
      case 'about': return <div className="split">
        <Reveal><h2>{b.title}</h2>{cv(b.button)}</Reveal>
        <div>{b.body.split('\n\n').map((p,i) => <Reveal as="p" key={i}>{p}</Reveal>)}
          <Reveal as="blockquote"><Stamp text={b.end} /></Reveal>
        </div>
      </div>
      case 'fields': return <>
        <Reveal as="h2">{b.title}</Reveal>
        <div className="specialties">{b.items.map((field,i) => {
          const parts = field.title.split(' / ')
          return <Reveal as="article" key={i}>
            <Icon name={['film','event','pen'][i] || 'film'} />
            <h3>{parts.length > 1 && <span dir="ltr">{parts[0]} / </span>}{parts.at(-1)}</h3>
            <strong>{field.lead}</strong><p>{field.body}</p>
          </Reveal>
        })}</div>
      </>
      case 'work': return <Work block={b} items={featured} ui={ui} contact={has('contact')} />
      case 'clients': return <Clients block={b} logos={ribbon} />
      case 'process': return <Process block={b} />
      case 'career': return <>
        <Reveal as="h2">{b.title}</Reveal>
        {b.items.map((item,i) => <Reveal as="article" key={i}>
          <h3>{item.title}<small>{item.date}</small></h3><p>{item.body}</p>
        </Reveal>)}
        {cv(b.button)}
      </>
      case 'contact': return <Contact block={b} info={contactInfo} />
    }
  }
  return <>
    {intro && <div className="name-intro" aria-hidden="true" onAnimationEnd={event => {
      if (event.animationName === 'liftCurtain') setIntro(false)
    }}>
      <div className="intro-credit">
        <strong>{ui.intro}</strong>
        <span>{ui.introRole}</span>
      </div>
    </div>}
    <Header sections={sections} ui={ui} lang={lang} switchLanguage={() => setLang(lang === 'ar' ? 'en' : 'ar')} />

    <main>{sections.map(({id}) => <section key={id} id={id}><div className="wrap">{render(id)}</div></section>)}</main>
    <footer className="wrap">
      <div><h2>{footer.title}</h2><strong>{footer.name}</strong><p>{footer.role}</p></div>
      <div><a href="#start" title={ui.top}>{footer.top}</a><p>{footer.made}</p>
        <small>{footer.rights} {new Date().getFullYear()}</small></div>
      <small>{footer.note}</small>
    </footer>
    {notice && <div role="status" className="toast">{notice}</div>}
  </>
}

export default function App() {
  return <ContentProvider><ThemeStyle /><div id="start" className="story"><Page /></div></ContentProvider>
}
