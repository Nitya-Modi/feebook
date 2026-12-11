import { useParams } from 'react-router-dom'
import { useFetch } from '../api.js'
import { dateFmt, inr } from '../ui.jsx'

export default function Parent() {
  const { token } = useParams()
  const [d, , error] = useFetch(`/public/${token}`)

  if (error) return <p className="p-10 text-center text-ink/60">This link is not valid anymore. Please ask the teacher for a new one.</p>
  if (!d) return <p className="p-10 text-center text-ink/50">Loading…</p>

  const present = d.attendance.filter(a => a.present).length
  const pct = d.attendance.length ? Math.round((present / d.attendance.length) * 100) : null

  return (
    <div className="mx-auto max-w-lg px-4 py-8">
      <p className="text-sm text-ink/60">{d.batch} · {d.teacher}</p>
      <h1 className="mb-6 text-3xl font-semibold">{d.student.name}</h1>

      <div className="card p-5">
        <p className="label">Fees</p>
        {d.summary.pending > 0
          ? <p className="num font-display text-3xl font-semibold text-brick">{inr(d.summary.pending)} <span className="font-sans text-sm font-normal text-ink/60">pending</span></p>
          : <p className="font-display text-2xl font-semibold text-moss">All paid up</p>}
        <p className="mt-1 text-sm text-ink/60">{inr(d.student.monthlyFee)} per month · {inr(d.summary.paid)} paid so far</p>
      </div>

      <div className="card mt-4 p-5">
        <p className="label">Attendance (last {d.attendance.length} classes)</p>
        {pct === null ? <p className="text-sm text-ink/60">No classes marked yet.</p> : (
          <>
            <p className="num font-display text-3xl font-semibold">{pct}%</p>
            <div className="mt-3 flex flex-wrap gap-1">
              {[...d.attendance].reverse().map(a => (
                <span key={a.date} title={a.date} className={`h-5 w-5 rounded-sm ${a.present ? 'bg-moss' : 'bg-brick'}`} />
              ))}
            </div>
            <p className="mt-2 text-xs text-ink/60">Green = present, red = absent</p>
          </>
        )}
      </div>

      <h2 className="mb-2 mt-6 text-lg font-semibold">Payments</h2>
      <ul className="card divide-y divide-ink/10">
        {d.payments.map((p, i) => (
          <li key={i} className="flex justify-between p-3 pl-4 text-sm">
            <span className="text-ink/70">{dateFmt(p.paidOn)}</span>
            <span className="num font-medium">{inr(p.amount)}</span>
          </li>
        ))}
        {d.payments.length === 0 && <li className="p-4 text-center text-sm text-ink/60">No payments yet.</li>}
      </ul>
    </div>
  )
}
