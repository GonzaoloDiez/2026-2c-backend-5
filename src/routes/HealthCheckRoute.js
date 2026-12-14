import express from 'express'
import { HealthCheck } from '../controllers/HealthCheckController.js'

const router = express.Router()

router.get('/', HealthCheck)

export default router
