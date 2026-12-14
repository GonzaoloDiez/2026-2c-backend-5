import express from 'express'
import { AuthController } from '../controllers/AuthController.js'
import { authService, autenticar } from '../container.js'
import { SchemaValidator } from '../middlewares/SchemaValidator.js'
import {
  RegistroColectivoSchema,
  RegistroColaboradorSchema,
  LoginSchema
} from '../schemas/AuthSchema.js'

const router = express.Router()
const authController = new AuthController(authService)

// Registro: crea la cuenta y la entidad que representa, y devuelve el token (queda logueada).
router.post('/registro/colectivo', SchemaValidator(RegistroColectivoSchema), (req, res) =>
  authController.registrarColectivo(req, res)
)
router.post('/registro/colaborador', SchemaValidator(RegistroColaboradorSchema), (req, res) =>
  authController.registrarColaborador(req, res)
)

router.post('/login', SchemaValidator(LoginSchema), (req, res) =>
  authController.login(req, res)
)

// Para que el front recupere la sesión al recargar la página (con el token guardado).
router.get('/me', autenticar, (req, res) => authController.me(req, res))

export default router
