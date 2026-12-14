import express from 'express'
import swaggerUi from 'swagger-ui-express'
import { openApiDocument } from '../docs/openapi.js'

const router = express.Router()

// Documento crudo (para importar en Postman u otras herramientas).
router.get('/openapi.json', (req, res) => res.json(openApiDocument))

// Interfaz interactiva de Swagger UI.
router.use('/', swaggerUi.serve, swaggerUi.setup(openApiDocument))

export default router
