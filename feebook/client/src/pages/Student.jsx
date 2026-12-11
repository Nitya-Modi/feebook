import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, useFetch } from '../api.js'
import { dateFmt, inr, PayModal, reminderLink } from '../ui.jsx'

export default function Student() {
  const { id } = useParams()
  const nav = useNavigate()
  const [data, reload, error] = useFetch(`/students/${id}`)
  const [paying, setPaying] = useState(false)
  const [copied, setCopied] = useState(false)

  if (error) return <p className="text-brick">{error}</p>
  if (!data) return <p className="text-ink/50">Loading…</p>
  const { student, batch, payments, summary } = data

  const parentUrl = `${location.origin}/p/${student.shareToken}`
  const copy = async () => {
    await navigator.clipboard.writeText(parentUrl)
    setCopied(true); setTimeout(() => setCopied(false), 1800)
  }
  const removePayment = async pid => {
    if (confirm('Remove this payment?')) { await api(`/payments/${pid}`, { method: 'DELETE' }); reload() }
  }
  const removeStudent = async () => {
    if (confirm(`Delete ${student.name} and all records?`)) { await api(`/students/${id}`, { method: 'DELETE' }); nav(`/batches/${batch._id}`) }
  }

  return (
    <>
      <Link to={`/batches/${batch._id}`} className="text-sm text-ink/60 hover:underline">← {batch.name}</Link>
      <h1 className="mb-1 mt-1 text-3xl font-semibold">{student.name}</h1>
      <p className="text-ink/60">{student.parentName || 'Parent'} · {student.parentPhone} · {inr(student.monthlyFee)} / month · joined {dateFmt(student.joinedOn)}</p>

      <div className="mt-5 grid grid-cols-3 gap-3">
        <div className="card p-4"><p className="label">Billed so far</p><p className="num font-display text-xl font-semibold">{inr(summary.billed)}</p></div>
        <div className="card p-4"><p className="label">Paid</p><p className="num font-display text-xl font-semibold text-moss">{inr(summary.paid)}</p></div>
        <div className="card p-4"><p className="label">{summary.advance ? 'Advance' : 'Pending'}</p><p className={`num font-display text-xl font-semibold ${summary.pending ? 'text-brick' : ''}`}>{inr(summary.advance || summary.pending)}</p></div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <button className="btn" onClick={() => setPaying(true)}>Record payment</button>
        {summary.pending > 0 && (
          <a className="btn-quiet" target="_blank" rel="noreferrer" href={reminderLink(student, batch.name, summary, localStorage.getItem('teacher'))}>WhatsApp reminder</a>
        )}
        <button className="btn-quiet" onClick={copy}>{copied ? 'Link copied' : 'Copy parent link'}</button>
      </div>

      <h2 className="mb-3 mt-8 text-xl font-semibold">Payments</h2>
      <ul className="card divide-y divide-ink/10">
        {payments.map(p => (
          <li key={p._id} className="flex items-center justify-between p-3 pl-4">
            <div>
              <p className="num font-medium">{inr(p.amount)}</p>
              <p className="text-xs text-ink/60">{dateFmt(p.paidOn)}{p.note && ` · ${p.note}`}</p>
            </div>
            <button className="text-xs text-ink/50 hover:text-brick" onClick={() => removePayment(p._id)}>Remove</button>
          </li>
        ))}
        {payments.length === 0 && <li className="p-6 text-center text-ink/60">Nothing received yet.</li>}
      </ul>
      <button onClick={removeStudent} className="mt-8 text-sm text-brick hover:underline">Delete student</button>

      {paying && <PayModal student={student} pending={summary.pending} onClose={() => setPaying(false)} onDone={() => { setPaying(false); reload() }} />}
    </>
  )
}
