import { siteDefaults } from '../data/site'
import SiteEditor from './SiteEditor'
import { palette } from '../data/palette'
import { useCallback, useEffect, useState } from 'react'
import './admin.css'

const TOKEN_KEY = 'portfolio-admin-token'

function Login({ onLogin }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      })
      if (!res.ok) throw new Error('الرمز غير صحيح')
      const { token } = await res.json()
      localStorage.setItem(TOKEN_KEY, token)
      onLogin(token)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="adm-login">
      <form className="adm-login__box" onSubmit={submit}>
        <h1>لوحة التحكم</h1>
        <p className="adm-muted">أدخل رمز الدخول لإدارة الموقع</p>
        <label className="adm-field">
          <span>رمز الدخول</span>
          <input type="password" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="current-password" autoFocus required />
        </label>
        {error && <p className="adm-error">{error}</p>}
        <button className="adm-btn adm-btn--primary" disabled={busy}>{busy ? '...' : 'دخول'}</button>
      </form>
    </div>
  )
}

export default function Admin() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const [d, setD] = useState(null)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!token) return
    fetch('/api/data', { headers: { Authorization: 'Bearer ' + token } })
      .then(r => {
        if (r.status === 401) { localStorage.removeItem(TOKEN_KEY); setToken(null) }
        if (!r.ok) throw new Error()
        return r.json()
      })
      .then((json) => {
        json.theme ||= {}
        json.theme.palette = palette(json.theme)
        json.theme.sections ||= {}
        json.site.ui.introRole ??= siteDefaults.ui.introRole
        json.site.ui.en.introRole ??= siteDefaults.ui.en.introRole
        setD(json)
      })
      .catch(() => setStatus('تعذّر تحميل البيانات'))
  }, [token])

  const set = useCallback((path, value) => {
    setD((prev) => {
      const next = structuredClone(prev)
      const keys = path.split('.')
      let o = next
      for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]]
      o[keys[keys.length - 1]] = value
      return next
    })
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    setToken(null)
  }, [])

  const uploadImage = useCallback(async (file) => {
    const fd = new FormData()
    fd.append('image', file)
    const res = await fetch('/api/upload', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd })
    if (res.status === 401) { logout(); throw new Error('انتهت الجلسة') }
    if (!res.ok) throw new Error('تعذّر رفع الملف')
    const { url } = await res.json()
    return url
  }, [token, logout])

  const save = async () => {
    setBusy(true)
    setStatus('')
    try {
      const res = await fetch('/api/data', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(d),
      })
      if (res.status === 401) return logout()
      if (!res.ok) throw new Error('فشل الحفظ')
      setStatus('تم الحفظ بنجاح')
      setTimeout(() => setStatus(''), 2500)
    } catch (err) {
      setStatus(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (!token) return <Login onLogin={setToken} />
  if (!d) return <div className="adm-loading">{status || 'جارِ التحميل…'}</div>

  return (
    <div className="adm">
      <header className="adm-top">
        <h1>لوحة تحكم الموقع</h1>
        <div className="adm-top__actions">
          <a className="adm-btn" href="/" target="_blank" rel="noreferrer">عرض الموقع</a>
          <button className="adm-btn" onClick={logout}>خروج</button>
          <button className="adm-btn adm-btn--primary" onClick={save} disabled={busy}>{busy ? 'يحفظ…' : 'حفظ كل التغييرات'}</button>
        </div>
      </header>
      {status && <div className="adm-status">{status}</div>}

      <div className="adm-body">
        <SiteEditor {...{ d, set, uploadImage, setBusy, busy, setStatus }} />
      </div>
    </div>
  )
}
