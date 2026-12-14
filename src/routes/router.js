import express from 'express'

import healthCheckRoute from './HealthCheckRoute.js'
import colaboracionRoute from './ColaboracionRoute.js'
import ColectivoRoute from './ColectivoRoute.js'
import ProyectoRoute from './ProyectoRoute.js'
import ColaboradorRoute from './ColaboradorRoute.js'
import HabilidadRoute from './HabilidadRoute.js'
import GeoInformationRoute from './GeoInformationRoute.js'
import SeedRoute from './SeedRoute.js'
import MensajeRoute from './MensajeRoute.js'
import DocsRoute from './DocsRoute.js'

const router = express.Router()

router.get('/', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'API Código a Voluntad',
    endpoints: [
      '/health',
      '/seed',
      '/colectivos',
      '/proyectos',
      '/colaboradores',
      '/habilidades',
      '/colaboraciones',
      '/mensajes',
      '/geoinformation',
      '/api-docs'
    ]
  })
})

router.use('/health', healthCheckRoute)

router.use('/seed', SeedRoute)

router.use('/colaboraciones', colaboracionRoute)
router.use('/mensajes', MensajeRoute)

router.use('/colectivos', ColectivoRoute)
router.use('/proyectos', ProyectoRoute)
router.use('/colaboradores', ColaboradorRoute)
router.use('/habilidades', HabilidadRoute)

router.use('/geoinformation', GeoInformationRoute)
router.use('/api-docs', DocsRoute)

export default router
