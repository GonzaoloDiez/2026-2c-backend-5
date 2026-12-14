import express from 'express'
import { ColectivoController } from '../controllers/ColectivoController.js'
import { ColaboracionController } from '../controllers/ColaboracionController.js'
import {
  ColectivoSchema,
  ColectivoPatchSchema
} from '../schemas/ColectivoSchema.js'
import {
  ProyectoSchema,
  FinalizarProyectoSchema
} from '../schemas/ProyectoSchema.js'
import {
  PerfilSchema,
  PerfilPatchSchema
} from '../schemas/PerfilSchema.js'
import { SchemaValidator } from '../middlewares/SchemaValidator.js'
import { colectivoService, colaboracionService } from '../container.js'
import LogroRoute from './LogroRoute.js'

const router = express.Router()

const colectivoController = new ColectivoController(colectivoService)

// COLECTIVOS
router.get('/', (req, res) => colectivoController.findAll(req, res))
router.get('/:id', (req, res) => colectivoController.findById(req, res))

router.post('/', SchemaValidator(ColectivoSchema), (req, res) =>
  colectivoController.create(req, res)
)

router.put('/:id', SchemaValidator(ColectivoSchema), (req, res) =>
  colectivoController.update(req, res)
)

router.patch('/:id', SchemaValidator(ColectivoPatchSchema), (req, res) =>
  colectivoController.patch(req, res)
)

router.delete('/:id', (req, res) => colectivoController.delete(req, res))

// PROYECTOS (anidado bajo colectivos)
router.get('/:colectivoId/proyectos', (req, res) =>
  colectivoController.getProyectos(req, res)
)

router.post(
  '/:colectivoId/proyectos',
  SchemaValidator(ProyectoSchema),
  (req, res) => colectivoController.crearProyecto(req, res)
)

router.get('/:colectivoId/proyectos/:proyectoId', (req, res) =>
  colectivoController.getProyectoById(req, res)
)

router.put(
  '/:colectivoId/proyectos/:proyectoId',
  SchemaValidator(ProyectoSchema),
  (req, res) => colectivoController.actualizarProyecto(req, res)
)

router.patch(
  '/:colectivoId/proyectos/:proyectoId',
  SchemaValidator(FinalizarProyectoSchema),
  (req, res) => colectivoController.finalizarProyecto(req, res)
)

router.delete('/:colectivoId/proyectos/:proyectoId', (req, res) =>
  colectivoController.eliminarProyecto(req, res)
)

// PERFILES (anidados bajo colectivos/proyectos)
const PERFILES = '/:colectivoId/proyectos/:proyectoId/perfiles'

router.get(PERFILES, (req, res) => colectivoController.getPerfiles(req, res))

router.post(PERFILES, SchemaValidator(PerfilSchema), (req, res) =>
  colectivoController.crearPerfil(req, res)
)

router.get(`${PERFILES}/:perfilId`, (req, res) =>
  colectivoController.getPerfilById(req, res)
)

router.put(`${PERFILES}/:perfilId`, SchemaValidator(PerfilSchema), (req, res) =>
  colectivoController.actualizarPerfil(req, res)
)

router.patch(
  `${PERFILES}/:perfilId`,
  SchemaValidator(PerfilPatchSchema),
  (req, res) => colectivoController.modificarPerfil(req, res)
)

router.delete(`${PERFILES}/:perfilId`, (req, res) =>
  colectivoController.eliminarPerfil(req, res)
)

// COLABORACIONES vistas por el colectivo dueño: incluye el contacto de quienes se anotaron.
const colaboracionController = new ColaboracionController(colaboracionService)

router.get('/:colectivoId/proyectos/:proyectoId/colaboraciones', (req, res) =>
  colaboracionController.findByProyectoDelColectivo(req, res)
)

router.use('/:colectivoId/proyectos/:proyectoId/logros', LogroRoute)

export default router
