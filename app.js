import fs from 'fs'
import path from 'path'
import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import router from './src/routes/router.js'
import { NotFoundHandler } from './src/middlewares/NotFoundHandler.js'
import { ErrorHandler } from './src/middlewares/ErrorHandler.js'

const app = express()
const logpath = path.join(import.meta.dirname, `access-${new Date().toISOString().slice(0, 10)}.log`)
const accessLogStream = fs.createWriteStream(
  logpath,
  { flags: 'a' }
)

app.use(express.json())
app.use(cors())
app.use(morgan('combined', { stream: accessLogStream }))
app.use(router)
app.use(NotFoundHandler)
app.use(ErrorHandler)

export { app }
