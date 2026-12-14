import express from 'express'
import { ColaboradorController } from '../controllers/ColaboradorController.js'
import { ColaboracionController } from '../controllers/ColaboracionController.js'
import { MensajeController } from '../controllers/MensajeController.js'
import { colaboradorService, colaboracionService, mensajeService } from '../container.js'
import { SchemaValidator } from '../middlewares/SchemaValidator.js'
import { QueryValidator } from '../middlewares/QueryValidator.js'
import {
  ColaboradorSchema,
  ColaboradorPatchSchema,
  ColaboradoresSugeridosQuerySchema
} from '../schemas/ColaboradorSchema.js'

const router = express.Router()

const colaboradorController = new ColaboradorController(colaboradorService)

router.get('/', (req, res) => colaboradorController.findAll(req, res))
// Colaboradoras aptas para un perfil: ?colectivoId=&proyectoId=&perfilId=
router.get('/sugeridos', QueryValidator(ColaboradoresSugeridosQuerySchema), (req, res) =>
  colaboradorController.buscarParaPerfil(req, res)
)
router.get('/:id', (req, res) => colaboradorController.findById(req, res))
router.post('/', SchemaValidator(ColaboradorSchema), (req, res) =>
  colaboradorController.create(req, res)
)
router.put('/:id', SchemaValidator(ColaboradorSchema), (req, res) =>
  colaboradorController.update(req, res)
)
router.patch('/:id', SchemaValidator(ColaboradorPatchSchema), (req, res) =>
  colaboradorController.patch(req, res)
)
router.delete('/:id', (req, res) => colaboradorController.delete(req, res))

// Historial de colaboraciones de la colaboradora
const colaboracionController = new ColaboracionController(colaboracionService)

router.get('/:colaboradorId/colaboraciones', (req, res) =>
  colaboracionController.findByColaboradorId(req, res)
)

// Bandeja de mensajes recibidos
const mensajeController = new MensajeController(mensajeService)

router.get('/:colaboradorId/mensajes', (req, res) =>
  mensajeController.findByColaboradorId(req, res)
)

export default router
