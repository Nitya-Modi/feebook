// Fees are billed monthly from the join month; payments are applied oldest-month-first.
export function summarize(student, payments, now = new Date()) {
  const joined = new Date(student.joinedOn)
  const months = []
  let y = joined.getFullYear(), m = joined.getMonth()
  while (y < now.getFullYear() || (y === now.getFullYear() && m <= now.getMonth())) {
    months.push(new Date(y, m, 1))
    if (++m > 11) { m = 0; y++ }
  }
  const billed = months.length * student.monthlyFee
  const paid = payments.reduce((s, p) => s + p.amount, 0)
  const pending = Math.max(billed - paid, 0)
  const clearedMonths = Math.floor(paid / student.monthlyFee)
  const oldestDue = pending > 0 ? months[Math.min(clearedMonths, months.length - 1)] : null
  return {
    billed, paid, pending,
    advance: Math.max(paid - billed, 0),
    monthsDue: pending > 0 ? Math.ceil(pending / student.monthlyFee) : 0,
    daysPending: oldestDue ? Math.floor((now - oldestDue) / 86400000) : 0
  }
}

export function groupBy(list, key) {
  const map = {}
  for (const item of list) (map[item[key]] ||= []).push(item)
  return map
}
