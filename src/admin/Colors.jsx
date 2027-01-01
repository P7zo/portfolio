import { defaults } from '../data/palette'

const colorLabels = { sand:'الخلفية البيج',ink:'الخلفية السوداء',lightText:'النص على البيج',darkText:'النص على الأسود',lightCard:'البطاقات الفاتحة',darkCard:'البطاقات الداكنة' }
export default function Colors({d,set}) {
  return <>
    <div className="swatches">
      {Object.entries(colorLabels).map(([key,label]) =>
        <label key={key}>{label}
          <input type="color" value={d.theme.palette[key]} onChange={e=>set('theme.palette.'+key,e.target.value)} />
          <code>{d.theme.palette[key]}</code>
        </label>)}
    </div>
    <div className="samples">{['light','dark'].map(mode=>
      <div key={mode} style={{background:d.theme.palette[mode === 'light' ? 'sand' : 'ink'],color:d.theme.palette[mode+'Text']}}>
        <strong>{d.site.home.name}</strong>
        <span style={{background:d.theme.palette[mode+'Card']}}>{d.site.home.work}</span>
      </div>)}</div>
    <h3>توزيع الألوان على الأقسام</h3>
    <div className="edit-grid">{d.site.sections.map(({id,label})=>
      <label key={id}>{label}<select value={d.theme.sections[id] || 'auto'} onChange={e=>set('theme.sections.'+id,e.target.value)}>
        <option value="auto">تلقائي حسب وضع الزائر</option>
        <option value="light">فاتح ثابت</option><option value="dark">داكن ثابت</option>
      </select></label>)}</div>
    <button className="adm-btn" onClick={() => {set('theme.palette',defaults); set('theme.sections',{})}}>استعادة البيج والأسود</button>
  </>
}
