import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api, useFetch } from '../api.js'

export default function Batches() {
  const [batches, reload, error] = useFetch('/batches')
  const [name, setName] = useState('')
  const [err, setErr] = useState('')

  async function add(e) {
    e.preventDefault()
    try {
      await api('/batches', { method: 'POST', body: { name } })
      setName(''); setErr(''); reload()
    } catch (e) { setErr(e.message) }
  }

  return (
    <>
      <h1 className="text-3xl font-semibold">Batches</h1>
      <form onSubmit={add} className="mt-5 flex gap-2">
        <input className="input max-w-xs" placeholder="e.g. Class 10 Maths" value={name} onChange={e => setName(e.target.value)} required />
        <button className="btn">Add batch</button>
      </form>
      {(err || error) && <p className="mt-2 text-sm text-brick">{err || error}</p>}
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {batches?.map(b => (
          <Link key={b._id} to={`/batches/${b._id}`} className="card block p-4 hover:border-moss">
            <p className="font-display text-lg font-semibold">{b.name}</p>
            <p className="text-sm text-ink/60">{b.students} student{b.students !== 1 && 's'}</p>
          </Link>
        ))}
        {batches?.length === 0 && <p className="text-ink/60">No batches yet.</p>}
      </div>
    </>
  )
}
