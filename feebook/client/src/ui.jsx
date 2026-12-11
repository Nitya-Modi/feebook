import { useState } from 'react'
import { api } from './api.js'

export const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN')
export const dateFmt = d => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

export function reminderLink(student, batch, summary, teacher) {
  const text =
    `Namaste ${student.parentName || 'ji'}, ${student.name} ki ${batch} ki fees ${inr(summary.pending)} baaki hai` +
    (summary.daysPending ? ` (${summary.daysPending} din se)` : '') +
    `. Jab suvidha ho tab jama kar dijiye. Dhanyavaad. - ${teacher}`
  return `https://wa.me/91${student.parentPhone}?text=${encodeURIComponent(text)}`
}

export function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-ink/40 p-4 sm:items-center" onClick={onClose}>
      <div className="card w-full max-w-sm p-5" onClick={e => e.stopPropagation()}>
        <h3 className="mb-4 text-lg font-semibold">{title}</h3>
        {children}
      </div>
    </div>
  )
}

export function PayModal({ student, pending, onClose, onDone }) {
  const [amount, setAmount] = useState(pending || '')
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')

  async function save(e) {
    e.preventDefault()
    try {
      await api('/payments', { method: 'POST', body: { student: student._id, amount: Number(amount), note } })
      onDone()
    } catch (e) { setErr(e.message) }
  }

  return (
    <Modal title={`Payment from ${student.name}`} onClose={onClose}>
      <form onSubmit={save} className="space-y-3">
        <div>
          <label className="label">Amount received (₹)</label>
          <input className="input num" type="number" min="1" value={amount} onChange={e => setAmount(e.target.value)} autoFocus required />
        </div>
        <div>
          <label className="label">Note (optional)</label>
          <input className="input" value={note} onChange={e => setNote(e.target.value)} placeholder="Cash / UPI" />
        </div>
        {err && <p className="text-sm text-brick">{err}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn-quiet" onClick={onClose}>Cancel</button>
          <button className="btn">Save</button>
        </div>
      </form>
    </Modal>
  )
}
