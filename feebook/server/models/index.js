import mongoose from 'mongoose'
import crypto from 'crypto'
const { Schema, model } = mongoose
const ref = name => ({ type: Schema.Types.ObjectId, ref: name, required: true, index: true })

export const User = model('User', new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false }
}, { timestamps: true }))

export const Batch = model('Batch', new Schema({
  teacher: ref('User'),
  name: { type: String, required: true, trim: true, maxlength: 60 }
}, { timestamps: true }))

export const Student = model('Student', new Schema({
  teacher: ref('User'),
  batch: ref('Batch'),
  name: { type: String, required: true, trim: true, maxlength: 80 },
  parentName: { type: String, trim: true, default: '' },
  parentPhone: { type: String, required: true, match: [/^\d{10}$/, 'Phone must be 10 digits'] },
  monthlyFee: { type: Number, required: true, min: [1, 'Fee must be at least 1'] },
  joinedOn: { type: Date, default: Date.now },
  shareToken: { type: String, unique: true, default: () => crypto.randomBytes(16).toString('hex') }
}, { timestamps: true }))

export const Payment = model('Payment', new Schema({
  teacher: ref('User'),
  student: ref('Student'),
  amount: { type: Number, required: true, min: [1, 'Amount must be at least 1'] },
  paidOn: { type: Date, default: Date.now },
  note: { type: String, trim: true, default: '' }
}, { timestamps: true }))

const attendance = new Schema({
  teacher: ref('User'),
  batch: ref('Batch'),
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  records: [{ _id: false, student: { type: Schema.Types.ObjectId, ref: 'Student' }, present: Boolean }]
})
attendance.index({ batch: 1, date: 1 }, { unique: true })
export const Attendance = model('Attendance', attendance)
