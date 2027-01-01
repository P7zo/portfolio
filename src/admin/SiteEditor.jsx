import { useState } from 'react'
import Colors from './Colors'
import { placement } from '../data/display'
import { siteDefaults } from '../data/site'

const labels = {
  intro:'اسم الانترو', introRole:'المسمى في الانترو', title:'العنوان', second:'السطر الثاني', name:'الاسم', role:'الدور أو المسمى', body:'النص', place:'الموقع',
  work:'زر الأعمال', contact:'زر التواصل', end:'الخاتمة', button:'نص الزر', lead:'العبارة الشخصية',
  client:'العميل', category:'التصنيف', cover:'الغلاف', video:'الفيديو', preview:'معاينة صامتة',
  images:'معرض الصور', logo:'الشعار', date:'التاريخ', whatsapp:'واتساب', email:'البريد', linkedin:'لينكدإن',
  made:'صُنع في', rights:'الحقوق', top:'العودة للأعلى', note:'ملاحظة', loading:'التحميل', ready:'اكتمال التحميل',
  browse:'استعراض الأعمال', about:'التعريف', dark:'الداكن', light:'الفاتح', hover:'تمرير المؤشر', play:'تشغيل',
  story:'عنوان الوصف', results:'المخرجات', next:'التالي', back:'العودة', ended:'نهاية الفيديو', away:'مغادرة التبويب',
  download:'إشعار التحميل', description:'وصف البحث', share:'عنوان المشاركة', summary:'وصف المشاركة',
  image:'صورة المشاركة', cv:'السيرة الذاتية', heroImage:'الصورة الشخصية', label:'اسم القسم في القائمة'
}
const formats = { cv:'application/pdf', video:'video/mp4,video/webm', preview:'video/mp4,video/webm' }
const media = ['cv','cover','logo','images','image','heroImage','video','preview']
const extra = { footer:'نهاية الموقع', ui:'العبارات التفاعلية', error:'صفحة الخطأ', seo:'البحث والمشاركة' }

export default function SiteEditor({ d, set, uploadImage, setBusy, busy, setStatus }) {
  const [tab, setTab] = useState('work')
  const [language, setLanguage] = useState('ar')
  const groups = [
    ['المحتوى',d.site.sections.map(({id,label}) => [id,id === 'clients' ? 'شريط الشعارات' : label])],
    ['التصميم',[['palette','الألوان'],['sections','القائمة والترتيب'],['files','الصورة والسيرة']]],
    ['إعدادات الموقع',Object.entries(extra)]
  ]
  function file(key, value, path) {
    const gallery = key === 'images'
    const accept = formats[key] || 'image/jpeg,image/png,image/webp,image/avif,image/gif'
    return <div key={path} className="asset">
      <label>{labels[key]}
        <input type="file" accept={accept} multiple={gallery} onChange={async e => {
          const files = Array.from(e.target.files)
          e.target.value = ''
          if (!files.length) return
          setBusy(true)
          setStatus('جارِ الرفع…')
          try {
            const urls = []
            for (const f of files) {
              if (!accept.split(',').includes(f.type)) throw Error('نوع الملف غير مناسب')
              urls.push(await uploadImage(f))
            }
            set(path, gallery ? value.concat(urls) : urls[0])
            setStatus('تم الرفع، احفظ التغييرات لتطبيقها')
          } catch (err) { setStatus(err.message) }
          finally { setBusy(false) }
        }} />
      </label>
      {(gallery ? value : [value]).map((url,i) => url && <div key={i}>
        <a href={url} target="_blank" rel="noreferrer">
          {formats[key] ? 'عرض الملف' : <img src={url} alt={labels[key]} loading="lazy" />}
        </a>
        {key !== 'heroImage' && <button className="adm-btn" onClick={() =>
          set(path,gallery ? value.filter((_,j) => i !== j) : '')}>إزالة</button>}
      </div>)}
    </div>
  }

  function fields(obj, root) {
    const english = language === 'en' && obj.en
    const text = english ? obj.en : obj
    const pathRoot = english ? root + '.en' : root
    const keys = Object.keys(text).filter(k => !['id','en','hidden','placement','projectId','logoSet','loading','ready'].includes(k) && !media.includes(k))
    for (const key of media) if (key in obj && !(key === 'logo' && obj.id)) keys.push(key)
    return keys.map(key => {
      const asset = media.includes(key)
      const value = asset ? obj[key] : text[key]
      const path = (asset ? root : pathRoot) + '.' + key
      if (asset) return file(key,value,path)
      if (key === 'placement' || (key === 'logo' && obj.id) || key === 'id' || typeof value !== 'string') return null
      return <label key={path}>{labels[key]}
        <textarea dir={english ? 'ltr' : 'rtl'} rows={['body','description','role'].includes(key) ? 4 : 2}
          value={value} onChange={e => set(path,e.target.value)} />
      </label>
    })
  }

  function list(id) {
    const sections = id === 'sections'
    const path = sections ? 'site.sections' : 'site.' + id + '.items'
    const items = sections ? d.site.sections : d.site[id].items
    function move(i, delta) {
      const next = [...items]
      next.splice(i + delta,0,...next.splice(i,1))
      set(path,next)
    }
    function add() {
      const item = id === 'clients' ? { name:'', en:{name:''}, logo:'', hidden:false } : structuredClone(siteDefaults[id].items[0])
      for (const key in item) if (typeof item[key] === 'string') item[key] = ''
      for (const key in item.en) item.en[key] = ''
      if (id === 'work') { item.id = crypto.randomUUID(); item.placement = 'top'; item.hidden = false; item.logo = '' }
      set(path,[...items,item])
    }
    return <>
      {id === 'work' && <p>أضف أي عدد من المشاريع واختر مكان كل واحد. ارفع الفيديو الكامل فقط لمعاينة أول ٥ ثوانٍ تلقائيًا، أو ارفع مقطع معاينة مخصصًا.</p>}
      {items.map((item,i) => <details key={item.id || i} ref={node => { if (node && id === 'work' && !item.title) node.open = true }}>
        <summary>{item.label || item.name || item.title || 'عنصر جديد'} {item.hidden && '— مخفي'}</summary>
        <div className="sort">
          <button className="adm-btn" disabled={!i} onClick={() => move(i,-1)}>للأعلى</button>
          <button className="adm-btn" disabled={i === items.length-1} onClick={() => move(i,1)}>للأسفل</button>
          <label><input type="checkbox" checked={!!item.hidden}
            onChange={e => set(path + '.' + i + '.hidden', e.target.checked)} /> إخفاء</label>
          {!sections && <button className="adm-btn" onClick={() => {
            if (confirm('إزالة العنصر من القائمة؟')) set(path,items.filter((_,j) => i !== j))
          }}>حذف</button>}
        </div>
        {id === 'work' && <>
          <label>مكان عرض المشروع
            <select value={placement(item,d.site.clients.items)}
              onChange={e => set(path + '.' + i + '.placement', e.target.value)}>
              <option value="top">فوق — الأعمال المختارة</option>
              <option value="bottom">تحت — شريط الشعارات</option>
              <option value="both">فوق وتحت</option>
            </select>
          </label>
          {placement(item,d.site.clients.items) !== 'top' && <>
            {file('logo',item.logo,path + '.' + i + '.logo')}
            {!item.logo && <p>{d.site.clients.items.some(c => c.projectId === item.id && c.logo)
              ? 'يُستخدم شعار الجهة المرتبط من قسم اشتغلت معهم'
              : 'ارفع شعار الجهة ليظهر المشروع في الشريط'}</p>}
          </>}
        </>}
        <div className="edit-grid">
          {fields(id === 'clients' ? {name:item.name,logo:item.logo,en:{name:item.en?.name || ''}} : item,path + '.' + i)}
        </div>
      </details>)}
      {!sections && <button className="adm-btn" onClick={add}>{id === 'work' ? 'إضافة مشروع' : id === 'clients' ? 'إضافة شعار' : 'إضافة'}</button>}
    </>
  }


  const block = d.site[tab]
  return <fieldset disabled={busy} className="editor">
    <aside>{groups.map(([title,links]) => <div key={title}>
      <small>{title}</small>
      {links.map(([id,label]) => <button key={id} aria-pressed={tab === id} onClick={()=>setTab(id)}>{label}</button>)}
    </div>)}</aside>
    <section className="adm-card" key={tab}>
      <div className="edit-head">
        <h2>{groups.flatMap(g=>g[1]).find(([id])=>id===tab)?.[1]}</h2>
        {block && <div>{['ar','en'].map(lang => <button key={lang} className="adm-btn" aria-pressed={language===lang}
          onClick={()=>setLanguage(lang)}>{lang === 'ar' ? 'العربية' : 'English'}</button>)}</div>}
      </div>
      {tab === 'palette' && <Colors d={d} set={set}/>}
      {tab === 'files' && <>
        {file('heroImage',d.heroImage,'heroImage')}
        {file('cv',d.site.cv,'site.cv')}
      </>}
      {tab === 'sections' && list(tab)}
      {block && tab !== 'sections' && <>
        <div className="edit-grid">{fields(block,'site.'+tab)}</div>
        {block.items && list(tab)}
        {tab === 'contact' && <>
          <h3>روابط التواصل</h3>
          {['whatsapp','phone','email','linkedin'].map(key => <label key={key}>{labels[key] || 'الهاتف لواتساب عند ترك الرابط فارغًا'}
            <input type="text" dir="ltr" value={d.contactInfo[key] || ''} onChange={e => set('contactInfo.'+key,e.target.value)} />
          </label>)}
        </>}
      </>}
    </section>
  </fieldset>
}
