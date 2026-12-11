import mongoose from 'mongoose'
import { Router } from 'express'
import PDFDocument from 'pdfkit'
import { protect } from '../middleware/protect.js'
import { Batch, Student, Payment, Attendance, User } from '../models/index.js'
import { summarize, groupBy } from '../lib/fees.js'

const r = Router()
r.use(protect)

const notFound = what => Object.assign(new Error(`${what} not found`), { status: 404 })
const own = (Model, id, teacher, what) =>
  Model.findOne({ _id: id, teacher }).then(doc => { if (!doc) throw notFound(what); return doc })

async function withSummary(students) {
  const payments = await Payment.find({ student: { $in: students.map(s => s._id) } }).lean()
  const byStudent = groupBy(payments, 'student')
  return students.map(s => ({ ...s, summary: summarize(s, byStudent[s._id] || []) }))
}

// batches
r.get('/batches', async (req, res) => {
  const [batches, counts] = await Promise.all([
    Batch.find({ teacher: req.user }).sort('name').lean(),
    Student.aggregate([{ $match: { teacher: new mongoose.Types.ObjectId(req.user) } }, { $group: { _id: '$batch', n: { $sum: 1 } } }])
  ])
  const n = Object.fromEntries(counts.map(c => [c._id, c.n]))
  res.json(batches.map(b => ({ ...b, students: n[b._id] || 0 })))
})

r.post('/batches', async (req, res) => {
  res.status(201).json(await Batch.create({ teacher: req.user, name: req.body.name }))
})

r.delete('/batches/:id', async (req, res) => {
  const batch = await own(Batch, req.params.id, req.user, 'Batch')
  const ids = (await Student.find({ batch: batch._id }).select('_id')).map(s => s._id)
  await Promise.all([
    Payment.deleteMany({ student: { $in: ids } }),
    Student.deleteMany({ batch: batch._id }),
    Attendance.deleteMany({ batch: batch._id }),
    batch.deleteOne()
  ])
  res.json({ ok: true })
})

// students
r.get('/students', async (req, res) => {
  const students = await Student.find({ teacher: req.user, batch: req.query.batch }).sort('name').lean()
  res.json(await withSummary(students))
})

r.post('/students', async (req, res) => {
  await own(Batch, req.body.batch, req.user, 'Batch')
  const { batch, name, parentName, parentPhone, monthlyFee, joinedOn } = req.body
  res.status(201).json(await Student.create({ teacher: req.user, batch, name, parentName, parentPhone, monthlyFee, joinedOn: joinedOn || undefined }))
})

r.get('/students/:id', async (req, res) => {
  const student = (await own(Student, req.params.id, req.user, 'Student')).toObject()
  const [batch, payments] = await Promise.all([
    Batch.findById(student.batch).lean(),
    Payment.find({ student: student._id }).sort('-paidOn').lean()
  ])
  res.json({ student, batch, payments, summary: summarize(student, payments) })
})

r.delete('/students/:id', async (req, res) => {
  const s = await own(Student, req.params.id, req.user, 'Student')
  await Promise.all([Payment.deleteMany({ student: s._id }), s.deleteOne()])
  res.json({ ok: true })
})

// payments
r.post('/payments', async (req, res) => {
  const student = await own(Student, req.body.student, req.user, 'Student')
  const { amount, note, paidOn } = req.body
  res.status(201).json(await Payment.create({ teacher: req.user, student: student._id, amount, note, paidOn: paidOn || undefined }))
})

r.delete('/payments/:id', async (req, res) => {
  await (await own(Payment, req.params.id, req.user, 'Payment')).deleteOne()
  res.json({ ok: true })
})

// pending list
r.get('/dues', async (req, res) => {
  const [students, batches, payments] = await Promise.all([
    Student.find({ teacher: req.user }).lean(),
    Batch.find({ teacher: req.user }).lean(),
    Payment.find({ teacher: req.user }).lean()
  ])
  const batchName = Object.fromEntries(batches.map(b => [b._id, b.name]))
  const byStudent = groupBy(payments, 'student')
  const items = students
    .map(s => ({ student: s, batch: batchName[s.batch], summary: summarize(s, byStudent[s._id] || []) }))
    .filter(i => i.summary.pending > 0)
    .sort((a, b) => b.summary.daysPending - a.summary.daysPending)
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  res.json({
    items,
    totalPending: items.reduce((s, i) => s + i.summary.pending, 0),
    collectedThisMonth: payments.filter(p => p.paidOn >= monthStart).reduce((s, p) => s + p.amount, 0),
    totalStudents: students.length
  })
})

// attendance
const validDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '')

r.get('/attendance', async (req, res) => {
  const { batch, date } = req.query
  if (!validDate(date)) return res.status(400).json({ message: 'Invalid date' })
  await own(Batch, batch, req.user, 'Batch')
  const [students, record] = await Promise.all([
    Student.find({ batch, teacher: req.user }).sort('name').select('name').lean(),
    Attendance.findOne({ batch, date }).lean()
  ])
  const marked = Object.fromEntries((record?.records || []).map(x => [x.student, x.present]))
  res.json({ saved: !!record, students: students.map(s => ({ _id: s._id, name: s.name, present: marked[s._id] ?? true })) })
})

r.put('/attendance', async (req, res) => {
  const { batch, date, records } = req.body
  if (!validDate(date) || !Array.isArray(records)) return res.status(400).json({ message: 'Invalid data' })
  await own(Batch, batch, req.user, 'Batch')
  await Attendance.findOneAndUpdate({ batch, date }, { teacher: req.user, records }, { upsert: true })
  res.json({ ok: true })
})

// monthly pdf
r.get('/reports/monthly', async (req, res) => {
  const { batch: batchId, month } = req.query
  if (!/^\d{4}-\d{2}$/.test(month || '')) return res.status(400).json({ message: 'Invalid month' })
  const batch = await own(Batch, batchId, req.user, 'Batch')
  const [teacher, students, days] = await Promise.all([
    User.findById(req.user).lean(),
    Student.find({ batch: batch._id }).sort('name').lean(),
    Attendance.find({ batch: batch._id, date: new RegExp('^' + month) }).lean()
  ])
  const rows = await withSummary(students)
  const label = new Date(month + '-01').toLocaleString('en-IN', { month: 'long', year: 'numeric' })

  const doc = new PDFDocument({ margin: 44, size: 'A4' })
  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', `attachment; filename="${batch.name}-${month}.pdf"`)
  doc.pipe(res)

  doc.font('Helvetica-Bold').fontSize(20).text(batch.name)
  doc.font('Helvetica').fontSize(11).fillColor('#555').text(`${label}  |  ${teacher.name}  |  ${days.length} classes held`)
  doc.moveDown(1.2)

  const cols = [44, 230, 300, 370, 440]
  const head = (y, vals, bold) => {
    doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(10).fillColor('#111')
    vals.forEach((v, i) => doc.text(String(v), cols[i], y, { width: i === 0 ? 180 : 70 }))
  }
  let y = doc.y
  head(y, ['Student', 'Present', 'Absent', 'Attendance', 'Fees due'], true)
  doc.moveTo(44, y + 16).lineTo(551, y + 16).strokeColor('#999').stroke()
  y += 24
  for (const s of rows) {
    const present = days.filter(d => d.records.some(x => String(x.student) === String(s._id) && x.present)).length
    const held = days.filter(d => d.records.some(x => String(x.student) === String(s._id))).length
    const pct = held ? Math.round((present / held) * 100) + '%' : '-'
    if (y > 770) { doc.addPage(); y = 44 }
    head(y, [s.name, present, held - present, pct, 'Rs ' + s.summary.pending])
    y += 20
  }
  doc.moveDown(2).fontSize(9).fillColor('#777').text('Generated by FeeBook', 44, y + 16)
  doc.end()
})

export default r
