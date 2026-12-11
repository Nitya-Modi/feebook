import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useFetch } from '../api.js'
import { inr, PayModal, reminderLink } from '../ui.jsx'

export default function Dues() {
  const [data, reload, error] = useFetch('/dues')
  const [paying, setPaying] = useState(null)
  const teacher = localStorage.getItem('teacher')

  if (error) return <p className="text-brick">{error}</p>
  if (!data) return <p className="text-ink/50">Loading…</p>

  const stat = (label, value, tone = '') => (
    <div className="card p-4">
      <p className="label">{label}</p>
      <p className={`num font-display text-2xl font-semibold ${tone}`}>{value}</p>
    </div>
  )

  return (
    <>
      <h1 className="text-3xl font-semibold">Pending fees</h1>
      <div className="mt-5 grid grid-cols-3 gap-3">
        {stat('Total pending', inr(data.totalPending), 'text-brick')}
        {stat('Collected this month', inr(data.collectedThisMonth), 'text-moss')}
        {stat('Students', data.totalStudents)}
      </div>

      {data.items.length === 0 ? (
        <div className="card mt-6 p-8 text-center text-ink/60">
          {data.totalStudents ? 'Everyone is paid up.' : <>No students yet. <Link className="font-medium text-moss underline" to="/batches">Create a batch</Link> to begin.</>}
        </div>
      ) : (
        <ul className="card mt-6 divide-y divide-ink/10">
          {data.items.map(({ student, batch, summary }) => (
            <li key={student._id} className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <Link to={`/students/${student._id}`} className="font-medium hover:underline">{student.name}</Link>
                <p className="text-sm text-ink/60">{batch} · {summary.monthsDue} month{summary.monthsDue > 1 && 's'} due</p>
              </div>
              <div className="text-right">
                <p className="num font-semibold text-brick">{inr(summary.pending)}</p>
                <p className={`text-xs ${summary.daysPending > 30 ? 'font-medium text-brick' : 'text-ink/60'}`}>{summary.daysPending} days</p>
              </div>
              <div className="flex gap-2">
                <a className="btn-quiet" target="_blank" rel="noreferrer" href={reminderLink(student, batch, summary, teacher)}>Remind</a>
                <button className="btn" onClick={() => setPaying({ student, pending: summary.pending })}>Got paid</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {paying && <PayModal {...paying} onClose={() => setPaying(null)} onDone={() => { setPaying(null); reload() }} />}
    </>
  )
}
