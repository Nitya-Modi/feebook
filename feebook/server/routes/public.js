import { Router } from 'express'
import { Student, Batch, Payment, Attendance, User } from '../models/index.js'
import { summarize } from '../lib/fees.js'

const r = Router()

r.get('/:token', async (req, res) => {
  if (!/^[a-f0-9]{32}$/.test(req.params.token)) return res.status(404).json({ message: 'Link not valid' })
  const student = await Student.findOne({ shareToken: req.params.token }).lean()
  if (!student) return res.status(404).json({ message: 'Link not valid' })
  const [batch, teacher, payments, days] = await Promise.all([
    Batch.findById(student.batch).lean(),
    User.findById(student.teacher).lean(),
    Payment.find({ student: student._id }).sort('-paidOn').lean(),
    Attendance.find({ batch: student.batch, 'records.student': student._id }).sort('-date').limit(60).lean()
  ])
  const attendance = days.map(d => ({ date: d.date, present: d.records.find(x => String(x.student) === String(student._id)).present }))
  res.json({
    student: { name: student.name, monthlyFee: student.monthlyFee },
    batch: batch.name,
    teacher: teacher.name,
    summary: summarize(student, payments),
    payments: payments.map(p => ({ amount: p.amount, paidOn: p.paidOn, note: p.note })),
    attendance
  })
})

export default r
