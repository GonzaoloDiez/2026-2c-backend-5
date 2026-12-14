import express from 'express'
import { LogroController } from '../controllers/LogroController.js'
import { LogroSchema, LogroPatchSchema } from '../schemas/LogroSchema.js'
import { SchemaValidator } from '../middlewares/SchemaValidator.js'
import { logroService } from '../container.js'

const router = express.Router({ mergeParams: true })
const logroController = new LogroController(logroService)

router.post('/', SchemaValidator(LogroSchema), (req, res) => logroController.create(req, res))
router.put('/:logroId', SchemaValidator(LogroSchema), (req, res) => logroController.update(req, res))
router.patch('/:logroId', SchemaValidator(LogroPatchSchema), (req, res) => logroController.patch(req, res))
router.delete('/:logroId', (req, res) => logroController.delete(req, res))

export default router
