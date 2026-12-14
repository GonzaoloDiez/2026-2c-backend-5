import express from 'express'
import { HabilidadController } from '../controllers/HabilidadController.js'
import { habilidadService } from '../container.js'
import {
  HabilidadSchema,
  HabilidadPatchSchema
} from '../schemas/HabilidadSchema.js'
import { SchemaValidator } from '../middlewares/SchemaValidator.js'

const router = express.Router()

const habilidadController = new HabilidadController(habilidadService)

router.get('/', (req, res) => habilidadController.findAll(req, res))
router.get('/:codigo', (req, res) => habilidadController.findByCodigo(req, res))
router.post('/', SchemaValidator(HabilidadSchema), (req, res) =>
  habilidadController.create(req, res)
)
router.put('/:codigo', SchemaValidator(HabilidadSchema), (req, res) =>
  habilidadController.update(req, res)
)
router.patch('/:codigo', SchemaValidator(HabilidadPatchSchema), (req, res) =>
  habilidadController.patch(req, res)
)
router.delete('/:codigo', (req, res) => habilidadController.delete(req, res))

export default router
