import { Navigate, NavLink, Route, Routes, useNavigate } from 'react-router-dom'
import Auth from './pages/Auth.jsx'
import Dues from './pages/Dues.jsx'
import Batches from './pages/Batches.jsx'
import Batch from './pages/Batch.jsx'
import Student from './pages/Student.jsx'
import Parent from './pages/Parent.jsx'

function Shell({ children }) {
  const nav = useNavigate()
  if (!localStorage.getItem('token')) return <Navigate to="/login" replace />
  const link = ({ isActive }) => 'pb-1 text-sm font-medium ' + (isActive ? 'border-b-2 border-moss text-moss' : 'text-ink/60 hover:text-ink')
  return (
    <>
      <header className="border-b border-ink/15">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-7">
            <span className="font-display text-2xl font-semibold tracking-tight">FeeBook</span>
            <nav className="flex gap-5 pt-1">
              <NavLink to="/" end className={link}>Pending</NavLink>
              <NavLink to="/batches" className={link}>Batches</NavLink>
            </nav>
          </div>
          <button className="text-sm text-ink/60 hover:text-ink" onClick={() => { localStorage.clear(); nav('/login') }}>Log out</button>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8">{children}</main>
    </>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Auth mode="login" />} />
      <Route path="/register" element={<Auth mode="register" />} />
      <Route path="/p/:token" element={<Parent />} />
      <Route path="/" element={<Shell><Dues /></Shell>} />
      <Route path="/batches" element={<Shell><Batches /></Shell>} />
      <Route path="/batches/:id" element={<Shell><Batch /></Shell>} />
      <Route path="/students/:id" element={<Shell><Student /></Shell>} />
    </Routes>
  )
}
