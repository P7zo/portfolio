import { createContext, useContext, useEffect, useState } from 'react'
import { siteDefaults } from '../data/site.js'

const ContentContext = createContext(null)
const snapshot = document.getElementById('portfolio-data')
const fallback = {
  site: siteDefaults, heroImage: '/images/hero/awadh.png',
  contactInfo: { phone: '+966583051517', email: 'Awadfalmutiri@gmail.com',
    linkedin: 'https://www.linkedin.com/in/awadh-almutairi-86b0933ab' }
}

export function ContentProvider({ children }) {
  const [data, setData] = useState(() => snapshot ? JSON.parse(snapshot.textContent) : fallback)
  useEffect(() => {
    if (!snapshot) fetch('/api/content').then(r => r.json()).then(d => {
      if (d.site) setData(d)
    }).catch(() => {})
  }, [])
  return <ContentContext.Provider value={{ data }}>{children}</ContentContext.Provider>
}

export const useContent = () => useContext(ContentContext)
