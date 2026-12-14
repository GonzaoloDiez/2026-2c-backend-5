import express from 'express'
import { ColaboracionController } from '../controllers/ColaboracionController.js'
import { colaboracionService } from '../container.js'
import { SchemaValidator } from '../middlewares/SchemaValidator.js'
import { ColaboracionDateSchema } from '../schemas/ColaboracionSchema.js'

const colaboracionController = new ColaboracionController(colaboracionService)
const router = express.Router()

// Operaciones sobre una colaboración por su id. Anotarse y listar viven anidadas:
// /proyectos/:proyectoId/colaboraciones y /colaboradores/:colaboradorId/colaboraciones.
router
  .route('/:id')
  .get((req, res) => colaboracionController.findById(req, res))
  // Sin el validador req.json llega undefined y el update no cambia nada.
  .patch(SchemaValidator(ColaboracionDateSchema), (req, res) =>
    colaboracionController.update(req, res)
  )
  .delete((req, res) => colaboracionController.delete(req, res))

export default router
