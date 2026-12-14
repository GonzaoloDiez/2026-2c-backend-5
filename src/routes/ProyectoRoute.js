import express from 'express'
import { ProyectoController } from '../controllers/ProyectoController.js'
import { LogroController } from '../controllers/LogroController.js'
import { ColaboracionController } from '../controllers/ColaboracionController.js'
import { PerfilController } from '../controllers/PerfilController.js'
import {
  proyectoService,
  perfilService,
  logroService,
  colaboracionService
} from '../container.js'
import { SchemaValidator } from '../middlewares/SchemaValidator.js'
import { QueryValidator } from '../middlewares/QueryValidator.js'
import { ProyectosSugeridosQuerySchema } from '../schemas/ProyectoSchema.js'
import { ColaboracionSchema } from '../schemas/ColaboracionSchema.js'

const router = express.Router()

const proyectoController = new ProyectoController(proyectoService)

// Lecturas transversales de proyectos de toda la plataforma.
// La creación y finalización viven anidadas bajo /colectivos/:id/proyectos.
router.get('/', (req, res) => proyectoController.findAll(req, res))
// Proyectos con algún perfil para el que la colaboradora es apta: ?colaboradorId=
router.get('/sugeridos', QueryValidator(ProyectosSugeridosQuerySchema), (req, res) =>
  proyectoController.buscarParaColaborador(req, res)
)
router.get('/:id', (req, res) => proyectoController.findById(req, res))

// PERFILES del proyecto, solo lectura (la edición es del colectivo dueño: /colectivos/:id/proyectos/:id/perfiles)
const perfilController = new PerfilController(perfilService)

router.get('/:proyectoId/perfiles', (req, res) => perfilController.findAll(req, res))
router.get('/:proyectoId/perfiles/:perfilId', (req, res) => perfilController.findById(req, res))

// LOGROS del proyecto (la carga es del colectivo dueño: /colectivos/:id/proyectos/:id/logros)
const logroController = new LogroController(logroService)

router.get('/:proyectoId/logros', (req, res) => logroController.findByProyecto(req, res))
router.get('/:proyectoId/logros/:logroId', (req, res) => logroController.findById(req, res))

// COLABORACIONES del proyecto: anotarse y ver quiénes colaboran (sin datos de contacto)
const colaboracionController = new ColaboracionController(colaboracionService)

router.get('/:proyectoId/colaboraciones', (req, res) =>
  colaboracionController.findByProyectoId(req, res)
)
router.post('/:proyectoId/colaboraciones', SchemaValidator(ColaboracionSchema), (req, res) =>
  colaboracionController.create(req, res)
)

export default router
