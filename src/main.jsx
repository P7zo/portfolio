import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

const Admin = lazy(() => import('./admin/Admin.jsx'))
const admin = /^\/admin\/?$/.test(location.pathname)
createRoot(document.getElementById('root')).render(
  <StrictMode><Suspense>{admin ? <Admin /> : <App />}</Suspense></StrictMode>
)
