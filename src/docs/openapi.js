import { createDocument } from 'zod-openapi'
import { healthPaths } from './paths/health.docs.js'
import { colectivosPaths } from './paths/colectivos.docs.js'
import { habilidadesPaths } from './paths/habilidades.docs.js'
import { colaboradoresPaths } from './paths/colaboradores.docs.js'
import { colaboracionesPaths } from './paths/colaboraciones.docs.js'
import { mensajesPaths } from './paths/mensajes.docs.js'
import { proyectosPaths } from './paths/proyectos.docs.js'
import { perfilesPaths } from './paths/perfiles.docs.js'
import { logrosPaths } from './paths/logros.docs.js'
import { geoinformationPaths } from './paths/geoinformation.docs.js'

// Documento OpenAPI de la API. Cada recurso aporta sus rutas desde src/docs/paths/.
// Al sumar un recurso: crear su archivo *.docs.js y agregarlo a `paths` y a `tags`.
export const buildOpenApiDocument = () =>
  createDocument({
    openapi: '3.1.0',
    info: {
      title: 'Código a Voluntad - API',
      version: '1.0.0',
      description:
        'API REST de la plataforma Código a Voluntad (UTN FRBA - Desarrollo de Software) - Grupo 5.'
    },
    tags: [
      { name: 'Salud', description: 'Estado del servicio' },
      { name: 'Colectivos', description: 'Organizaciones que publican proyectos' },
      { name: 'Habilidades', description: 'Catálogo de habilidades de desarrollo' },
      { name: 'Proyectos', description: 'Proyectos de los colectivos y su cierre manual' },
      { name: 'Perfiles', description: 'Perfiles que necesita cubrir cada proyecto' },
      { name: 'Logros', description: 'Historial de avances de cada proyecto' },
      { name: 'Colaboradores', description: 'Personas que ofrecen sus conocimientos' },
      { name: 'Colaboraciones', description: 'Participaciones de colaboradores en proyectos' },
      { name: 'Búsquedas', description: 'Colaboradoras para un perfil y proyectos para una colaboradora' },
      { name: 'Mensajes', description: 'Mensajería interna entre colectivos y colaboradores' },
      { name: 'Geoinformación', description: 'Provincias y localidades desde la caché en memoria' }
    ],
    paths: {
      ...healthPaths,
      ...colectivosPaths,
      ...habilidadesPaths,
      ...proyectosPaths,
      ...perfilesPaths,
      ...logrosPaths,
      ...colaboradoresPaths,
      ...colaboracionesPaths,
      ...mensajesPaths,
      ...geoinformationPaths
    }
  })

export const openApiDocument = buildOpenApiDocument()
