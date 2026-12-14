import express from 'express'
import { NotificacionController } from '../controllers/NotificacionController.js'
import { notificacionService, autenticar } from '../container.js'
import { Autorizar } from '../middlewares/Autorizar.js'
import { Rol } from '../domains/enums/Rol.js'

const router = express.Router()
const notificacionController = new NotificacionController(notificacionService)

// Las bandejas viven anidadas: /colaboradores/:id/notificaciones y /colectivos/:id/notificaciones.
// Marcar como leída necesita sesión: solo el destinatario puede (lo controla el service).
router.patch('/:id/leida', autenticar, Autorizar(Rol.COLECTIVO, Rol.COLABORADOR), (req, res) => notificacionController.marcarComoLeida(req, res))

export default router
