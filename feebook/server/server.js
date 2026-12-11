import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'
import auth from './routes/auth.js'
import api from './routes/api.js'
import pub from './routes/public.js'

const app = express()
app.use(cors({ origin: process.env.CLIENT_URL || true }))
app.use(express.json())

app.use('/api/auth', auth)
app.use('/api/public', pub)
app.use('/api', api)

app.use((err, req, res, next) => {
  const bad = err.name === 'ValidationError' || err.name === 'CastError'
  const status = bad ? 400 : err.status || 500
  res.status(status).json({ message: status === 500 ? 'Something went wrong' : err.message })
})

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => app.listen(process.env.PORT || 5000, () => console.log('FeeBook API running')))
  .catch(e => { console.error(e.message); process.exit(1) })
