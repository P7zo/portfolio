import { siteDefaults, installLogos } from '../src/data/site.js'
import { randomUUID, randomBytes } from 'node:crypto'
import express from 'express'
import multer from 'multer'
import jwt from 'jsonwebtoken'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defaultData } from '../src/data/content.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(__dirname, '..')

// --- config ---
const PORT = process.env.PORT || 3001
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data')
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads')
const DATA_FILE = path.join(DATA_DIR, 'data.json')
const DIST_DIR = path.join(ROOT, 'dist')

// Single access code (no email). Falls back to ADMIN_PASSWORD for compatibility.
const ADMIN_CODE = process.env.ADMIN_CODE || process.env.ADMIN_PASSWORD || (process.env.NODE_ENV === 'production' ? null : 'change-me')
const JWT_SECRET = process.env.JWT_SECRET || randomBytes(32).toString('hex')

// --- storage ---
fs.mkdirSync(UPLOAD_DIR, { recursive: true })

function loadData() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'))
    }
  } catch (e) {
    throw new Error('Cannot read stored data', { cause: e })
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(defaultData, null, 2))
  return JSON.parse(JSON.stringify(defaultData))
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE + '.tmp', JSON.stringify(data, null, 2))
  fs.renameSync(DATA_FILE + '.tmp', DATA_FILE)
}

let data = loadData()
// Upgrade earlier Arabic drafts without replacing custom copy or uploaded files.
if (!data.site) data.site = structuredClone(siteDefaults)
else if (!data.site.ui.en) {
  const site = data.site
  for (const section of site.sections) {
    const original = siteDefaults.sections.find(s => s.id === section.id)
    if (!original) continue
    section.en = original.en
    if (section.label === 'العملاء') section.label = original.label
  }
  for (const [key, block] of Object.entries(site)) {
    if (!block || !siteDefaults[key]?.en) continue
    block.en = siteDefaults[key].en
    for (const [i,item] of (block.items || []).entries()) {
      const defaults = siteDefaults[key].items
      const match = defaults.find(x => item.id ? x.id === item.id : item.name ? x.name === item.name : x.title === item.title?.replace(/\.$/,''))
      item.en = match?.en || Object.fromEntries(Object.keys(defaults[0].en).map(k => [k,'']))
      if (key === 'clients') block.items[i] = { projectId:'',title:'',body:'',role:'',images:[],video:'', ...match, ...item }
    }
  }
  site.ui.intro = siteDefaults.ui.intro
  if (site.home.second.startsWith('بس بتلقى لي شغل')) site.home.second = siteDefaults.home.second
  if (site.home.body.endsWith('كلنا فخورين فيه.')) site.home.body = siteDefaults.home.body
  if (site.about.title === 'طيب، من عوض؟') site.about.title = siteDefaults.about.title
  if (site.seo.summary.startsWith('بس بتلقى لي شغل')) site.seo.summary = siteDefaults.seo.summary
  data.site = JSON.parse(JSON.stringify(site, (_, v) => typeof v === 'string' ? v.replace(/\.(?=\n|$)/g,'') : v))
}
installLogos(data.site)
data.contactInfo.whatsapp ??= data.contactInfo.extraMethods?.find(m => m.href?.startsWith('https://wa.me/'))?.href || ''

function published() {
  const { heroImage, theme, contactInfo, site } = data
  const { phone, whatsapp, email, linkedin } = contactInfo
  const visible = site.sections.filter(s => !s.hidden)
  const page = { sections: visible, ui: site.ui, footer: site.footer, seo: site.seo, error: site.error, cv: site.cv }
  for (const { id } of visible) {
    const block = site[id]
    page[id] = block.items ? { ...block, items: block.items.filter(x => !x.hidden &&
      (id !== 'clients' || x.logo || x.projectId) && (id !== 'work' || x.title)) } : block
  }
  // Projects in the lower strip also need their details when the upper section is off.
  if (!page.work && page.clients) page.work = { items: site.work.items.filter(p => !p.hidden && p.title && p.placement !== 'top') }
  if (page.clients) page.clients.items = page.clients.items.map(({name,logo,projectId,en}) =>
    ({ name, logo, projectId, en:{name:en?.name} }))
  if (page.work) page.work.items = page.work.items.map(p =>
    p.placement === 'bottom' || !visible.some(s => s.id === 'work')
      ? { id:p.id, placement:p.placement, logo:p.logo, title:p.client || p.title, en:{title:p.en?.client || p.en?.title} }
      : p)
  return { heroImage, theme, contactInfo: { phone, whatsapp, email, linkedin }, site: page }
}

// --- app ---
const app = express()
app.use(express.json({ limit: '2mb' }))

// auth middleware
function auth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) return res.status(401).json({ error: 'unauthorized' })
  try {
    jwt.verify(token, JWT_SECRET)
    next()
  } catch {
    res.status(401).json({ error: 'invalid token' })
  }
}

const formats = {
  'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp',
  'image/gif': '.gif', 'image/avif': '.avif', 'application/pdf': '.pdf',
  'video/mp4': '.mp4', 'video/webm': '.webm',
}
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, randomUUID() + formats[file.mimetype]),
  }),
  limits: { fileSize: 200 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => cb(null, Object.hasOwn(formats, file.mimetype)),
})

// --- API ---
app.post('/api/login', (req, res) => {
  const { code } = req.body || {}
  if (code && code === ADMIN_CODE) {
    const token = jwt.sign({ sub: 'admin' }, JWT_SECRET, { expiresIn: '7d' })
    return res.json({ token })
  }
  res.status(401).json({ error: 'invalid code' })
})

app.get('/api/content', (req, res) => {
  res.json(published())
})

app.get('/api/data', auth, (req, res) => {
  res.set('Cache-Control', 'no-store').json(data)
})

app.put('/api/data', auth, (req, res) => {
  const body = req.body
  if (!body || !body.content || !body.site?.seo || !Array.isArray(body.site.sections) || !Array.isArray(body.projects)) {
    return res.status(400).json({ error: 'invalid payload' })
  }
  saveData(body)
  data = body
  res.json({ ok: true })
})

app.post('/api/upload', auth, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'no file' })
  res.json({ url: `/uploads/${req.file.filename}` })
})

// Auto-translate helper (Arabic <-> English) via the free MyMemory API.
app.post('/api/translate', auth, async (req, res) => {
  const { text, source, target } = req.body || {}
  if (!text || !text.trim()) return res.json({ text: '' })
  try {
    const url =
      'https://api.mymemory.translated.net/get?q=' +
      encodeURIComponent(text) +
      `&langpair=${source || 'ar'}|${target || 'en'}`
    const r = await fetch(url)
    const j = await r.json()
    res.json({ text: j?.responseData?.translatedText || '' })
  } catch (e) {
    res.status(502).json({ error: 'translate failed' })
  }
})

// uploaded images (persistent volume)
app.use('/uploads', (req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff')
  next()
}, express.static(UPLOAD_DIR), (req, res) => res.sendStatus(404))

// built client
const origin = 'https://awadhalmutairi.info'
const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

app.use(express.static(DIST_DIR, { index: false, setHeaders(res, file) {
  if (file.includes(path.sep + 'assets' + path.sep)) res.set('Cache-Control', 'public,max-age=31536000,immutable')
} }))
app.get('*', (req, res) => {
  const admin = /^\/admin\/?$/.test(req.path)
  const home = req.path === '/'
  const { seo } = data.site
  const fields = { ...seo, image: origin + (seo.image || '/images/share.jpg') }
  const html = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8')
    .replace(/__SITE_(\w+)__/g, (_, key) => escape(fields[key]))
    .replace('</head>', () => (home ? '' : '<meta name="robots" content="noindex">') +
      (admin ? '' : '<script id="portfolio-data" type="application/json">' +
        JSON.stringify(published()).replaceAll('<', '\\u003c') + '</script>') + '</head>')
  res.status(home || admin ? 200 : 404).set('Cache-Control', 'no-cache').send(html)
})

app.listen(PORT, process.env.HOST, () => {
  console.log(`Server on :${PORT}  (data: ${DATA_DIR})`)
})
