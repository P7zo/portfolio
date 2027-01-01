import { displayProjects } from '../src/data/display.js'
// Run after npm run build. Only touches a newly created temporary data directory.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { siteDefaults } from '../src/data/site.js'

const dir = mkdtempSync(join(tmpdir(), 'awadh-check-'))
const code = randomUUID()
const server = spawn(process.execPath,['server/index.js'],{
  env:{...process.env, DATA_DIR:dir, ADMIN_CODE:code, HOST:'127.0.0.1', PORT:'4298'}
})
const api = (path, opts) => fetch('http://127.0.0.1:4298' + path, opts)
try {
  await once(server.stdout,'data')
  assert.equal((await api('/api/data')).status,401)
  const { token } = await (await api('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code})})).json()
  const headers = {Authorization:'Bearer ' + token}
  const data = await (await api('/api/data',{headers})).json()
  assert.deepEqual(data.site,siteDefaults)
  const snapshot = structuredClone(data.projects)
  const home = await (await api('/')).text()
  assert.ok(home.includes(siteDefaults.seo.title) && !home.includes('__SITE_') && !home.includes('whatWeDid'))
  assert.equal((await api('/images/share.jpg')).status,200)
  assert.equal((await api('/missing')).status,404)
  assert.equal((await api('/admin')).status,200)
  for (const [type,bytes,key] of [
    ['image/webp',readFileSync('public/images/hero/portrait.webp'),'cover'],
    ['application/pdf','%PDF-1.7\n%%EOF','cv'],['video/mp4','ftypisom','video']
  ]) {
    const form = new FormData()
    form.append('image',new Blob([bytes],{type}),'file')
    const {url} = await (await api('/api/upload',{method:'POST',headers,body:form})).json()
    const file = await api(url)
    assert.equal(file.headers.get('content-type'),type)
    assert.deepEqual(Buffer.from(await file.arrayBuffer()),Buffer.from(bytes))
    if(key==='cv') data.site.cv = url
    else data.site.work.items[0][key] = url
  }
  data.site.sections[1].hidden = true
  data.site.work.items.reverse()
  const newProject = { ...data.site.work.items[0], id:'new', placement:'top' }
  data.site.work.items.push(newProject, { ...newProject, id:'lower', placement:'bottom', logo:'/logo.png' })
  data.site.clients.items[2].hidden = true
  data.site.seo.title = 'عنوان تجريبي'
  data.site.home.name = 'تجربة'
  const save = await api('/api/data',{method:'PUT',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(data)})
  assert.equal(save.status,200)
  assert.deepEqual(JSON.parse(readFileSync(join(dir,'data.json'))).projects,snapshot)
  const publicData = await (await api('/api/content')).json()
  assert.ok(!publicData.projects && !publicData.site.about)
  assert.equal(publicData.site.clients.items.length,6)
  assert.equal(publicData.site.work.items[0].id,'eid')
  const { featured, ribbon } = displayProjects(publicData.site)
  assert.deepEqual(featured.map(p => p.id), ['eid','coffee','new'])
  assert.ok(publicData.site.clients.items.every(c => !c.body && !c.images))
  assert.ok(!publicData.site.work.items.find(p => p.id === 'lower').body)
  assert.equal(ribbon.at(-1).project.id,'lower')
  assert.ok(ribbon.some(x => x.project?.id === 'coffee'))
  assert.equal(publicData.site.home.name,'تجربة')
  assert.ok((await (await api('/')).text()).includes('<title>عنوان تجريبي</title>'))
  console.log('OK: admin login, protected archive, media transport, save, filtering, order, metadata, 404')
} finally { server.kill() }
