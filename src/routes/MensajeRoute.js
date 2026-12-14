import express from 'express'
import { MensajeController } from '../controllers/MensajeController.js'
import { mensajeService } from '../container.js'
import { SchemaValidator } from '../middlewares/SchemaValidator.js'
import { MensajeLeidoSchema, MensajeSchema } from '../schemas/MensajeSchema.js'

const router = express.Router()
const mensajeController = new MensajeController(mensajeService)

// La bandeja de cada colaboradora vive anidada: /colaboradores/:colaboradorId/mensajes
router.post('/', SchemaValidator(MensajeSchema), (req, res) =>
  mensajeController.create(req, res)
)

router.patch('/:id/leido', SchemaValidator(MensajeLeidoSchema), (req, res) =>
  mensajeController.marcarComoLeido(req, res)
)

export default router
