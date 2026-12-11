import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api.js'

export default function Auth({ mode }) {
  const nav = useNavigate()
  const isNew = mode === 'register'
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [err, setErr] = useState('')
  const set = k => e => setForm({ ...form, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    try {
      const { token, user } = await api(`/auth/${mode}`, { method: 'POST', body: form })
      localStorage.setItem('token', token)
      localStorage.setItem('teacher', user.name)
      nav('/')
    } catch (e) { setErr(e.message) }
  }

  return (
    <div className="mx-auto grid min-h-screen max-w-4xl items-center gap-10 px-4 md:grid-cols-2">
      <div>
        <h1 className="font-display text-5xl font-semibold leading-tight tracking-tight">FeeBook</h1>
        <p className="mt-4 max-w-sm text-ink/70">
          Who has paid, who hasn't, and how many days it has been. Stop flipping through the old fee copy.
        </p>
      </div>
      <form onSubmit={submit} className="card space-y-4 p-6">
        <h2 className="text-xl font-semibold">{isNew ? 'Create your account' : 'Welcome back'}</h2>
        {isNew && (
          <div>
            <label className="label">Your name</label>
            <input className="input" value={form.name} onChange={set('name')} required />
          </div>
        )}
        <div>
          <label className="label">Email</label>
          <input className="input" type="email" value={form.email} onChange={set('email')} required />
        </div>
        <div>
          <label className="label">Password</label>
          <input className="input" type="password" minLength={6} value={form.password} onChange={set('password')} required />
        </div>
        {err && <p className="text-sm text-brick">{err}</p>}
        <button className="btn w-full">{isNew ? 'Sign up' : 'Log in'}</button>
        <p className="text-center text-sm text-ink/60">
          {isNew ? 'Already have an account? ' : 'New here? '}
          <Link className="font-medium text-moss underline" to={isNew ? '/login' : '/register'}>{isNew ? 'Log in' : 'Create one'}</Link>
        </p>
      </form>
    </div>
  )
}
