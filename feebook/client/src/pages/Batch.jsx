import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, useFetch } from '../api.js'
import { inr } from '../ui.jsx'

const today = () => new Date().toLocaleDateString('en-CA')

function Students({ id }) {
  const [list, reload] = useFetch(`/students?batch=${id}`)
  const empty = { name: '', parentName: '', parentPhone: '', monthlyFee: '' }
  const [form, setForm] = useState(empty)
  const [open, setOpen] = useState(false)
  const [err, setErr] = useState('')
  const set = k => e => setForm({ ...form, [k]: e.target.value })

  async function add(e) {
    e.preventDefault()
    try {
      await api('/students', { method: 'POST', body: { ...form, batch: id, monthlyFee: Number(form.monthlyFee) } })
      setForm(empty); setErr(''); setOpen(false); reload()
    } catch (e) { setErr(e.message) }
  }

  return (
    <>
      <button className="btn-quiet mb-4" onClick={() => setOpen(!open)}>{open ? 'Close' : '+ Add student'}</button>
      {open && (
        <form onSubmit={add} className="card mb-5 grid gap-3 p-4 sm:grid-cols-2">
          <div><label className="label">Student name</label><input className="input" value={form.name} onChange={set('name')} required /></div>
          <div><label className="label">Parent name</label><input className="input" value={form.parentName} onChange={set('parentName')} /></div>
          <div><label className="label">Parent WhatsApp (10 digits)</label><input className="input num" inputMode="numeric" value={form.parentPhone} onChange={set('parentPhone')} required /></div>
          <div><label className="label">Monthly fee (₹)</label><input className="input num" type="number" min="1" value={form.monthlyFee} onChange={set('monthlyFee')} required /></div>
          {err && <p className="text-sm text-brick sm:col-span-2">{err}</p>}
          <div className="sm:col-span-2"><button className="btn">Save student</button></div>
        </form>
      )}
      <ul className="card divide-y divide-ink/10">
        {list?.map(s => (
          <li key={s._id}>
            <Link to={`/students/${s._id}`} className="flex items-center justify-between p-4 hover:bg-ink/[0.03]">
              <div>
                <p className="font-medium">{s.name}</p>
                <p className="text-sm text-ink/60">{inr(s.monthlyFee)} / month</p>
              </div>
              <span className={`num text-sm font-medium ${s.summary.pending ? 'text-brick' : 'text-moss'}`}>
                {s.summary.pending ? inr(s.summary.pending) + ' due' : 'Paid up'}
              </span>
            </Link>
          </li>
        ))}
        {list?.length === 0 && <li className="p-6 text-center text-ink/60">No students in this batch yet.</li>}
      </ul>
    </>
  )
}

function Attendance({ id }) {
  const [date, setDate] = useState(today())
  const [month, setMonth] = useState(today().slice(0, 7))
  const [rows, setRows] = useState([])
  const [msg, setMsg] = useState('')

  useEffect(() => {
    setMsg('')
    api(`/attendance?batch=${id}&date=${date}`).then(r => setRows(r.students)).catch(e => setMsg(e.message))
  }, [id, date])

  const toggle = sid => setRows(rows.map(r => (r._id === sid ? { ...r, present: !r.present } : r)))

  async function save() {
    try {
      await api('/attendance', { method: 'PUT', body: { batch: id, date, records: rows.map(r => ({ student: r._id, present: r.present })) } })
      setMsg('Saved')
    } catch (e) { setMsg(e.message) }
  }

  async function report() {
    try {
      const blob = await api(`/reports/monthly?batch=${id}&month=${month}`, { blob: true })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `attendance-${month}.pdf`
      a.click()
    } catch (e) { setMsg(e.message) }
  }

  const presentCount = rows.filter(r => r.present).length

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div><label className="label">Date</label><input type="date" className="input" value={date} max={today()} onChange={e => setDate(e.target.value)} /></div>
        <button className="btn-quiet" onClick={() => setRows(rows.map(r => ({ ...r, present: true })))}>All present</button>
        <p className="num ml-auto text-sm text-ink/60">{presentCount} / {rows.length} present</p>
      </div>
      <ul className="card divide-y divide-ink/10">
        {rows.map(r => (
          <li key={r._id} className="flex items-center justify-between p-3 pl-4">
            <span>{r.name}</span>
            <button onClick={() => toggle(r._id)} className={`w-24 rounded-md py-1.5 text-sm font-medium ${r.present ? 'bg-moss/15 text-moss' : 'bg-brick/15 text-brick'}`}>
              {r.present ? 'Present' : 'Absent'}
            </button>
          </li>
        ))}
        {rows.length === 0 && <li className="p-6 text-center text-ink/60">Add students first.</li>}
      </ul>
      <div className="mt-4 flex items-center gap-3">
        <button className="btn" onClick={save} disabled={!rows.length}>Save attendance</button>
        {msg && <span className="text-sm text-ink/60">{msg}</span>}
      </div>
      <div className="mt-8 flex flex-wrap items-end gap-3 border-t border-ink/15 pt-6">
        <div><label className="label">Monthly report</label><input type="month" className="input" value={month} onChange={e => setMonth(e.target.value)} /></div>
        <button className="btn-quiet" onClick={report}>Download PDF</button>
      </div>
    </>
  )
}

export default function Batch() {
  const { id } = useParams()
  const nav = useNavigate()
  const [batches] = useFetch('/batches')
  const [tab, setTab] = useState('students')
  const batch = batches?.find(b => b._id === id)

  async function remove() {
    if (!confirm('Delete this batch with all its students, payments and attendance?')) return
    await api(`/batches/${id}`, { method: 'DELETE' })
    nav('/batches')
  }

  const tabCls = t => 'pb-2 text-sm font-medium ' + (tab === t ? 'border-b-2 border-moss text-moss' : 'text-ink/60')
  return (
    <>
      <Link to="/batches" className="text-sm text-ink/60 hover:underline">← Batches</Link>
      <div className="mb-5 mt-1 flex items-center justify-between">
        <h1 className="text-3xl font-semibold">{batch?.name || '…'}</h1>
        <button onClick={remove} className="text-sm text-brick hover:underline">Delete batch</button>
      </div>
      <div className="mb-5 flex gap-6 border-b border-ink/15">
        <button className={tabCls('students')} onClick={() => setTab('students')}>Students & fees</button>
        <button className={tabCls('attendance')} onClick={() => setTab('attendance')}>Attendance</button>
      </div>
      {tab === 'students' ? <Students id={id} /> : <Attendance id={id} />}
    </>
  )
}
