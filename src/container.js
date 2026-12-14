import { ColectivoRepository } from './repositories/ColectivoRepository.js'
import { ProyectoRepository } from './repositories/ProyectoRepository.js'
import { HabilidadRepository } from './repositories/HabilidadRepository.js'
import { ColaboradorRepository } from './repositories/ColaboradorRepository.js'
import { ColaboracionRepository } from './repositories/ColaboracionRepository.js'
import { MensajeRepository } from './repositories/MensajeRepository.js'
import { ProyectoService } from './services/ProyectoService.js'
import { ColectivoService } from './services/ColectivoService.js'
import { HabilidadService } from './services/HabilidadService.js'
import { ColaboradorService } from './services/ColaboradorService.js'
import { ColaboracionService } from './services/ColaboracionService.js'
import { PerfilService } from './services/PerfilService.js'
import { MensajeService } from './services/MensajeService.js'
import { GeoInformationSnapshot } from './snapshots/GeoInformationSnapshot.js'
import { GeoInformationApiService } from './services/GeoInformationApiService.js'
import { GeoInformationCache } from './cache/GeoInformationCache.js'
import { LogroRepository } from './repositories/LogroRepository.js'
import { LogroService } from './services/LogroService.js'

// Arma las dependencias de la app (repositorios -> services) una sola vez.
// Las instancias son únicas y las comparten todas las rutas (el snapshot de
// geoinformación, que vive en memoria, tiene que ser el mismo para la caché y la API).
const colectivoRepository = new ColectivoRepository()
const proyectoRepository = new ProyectoRepository()
const habilidadRepository = new HabilidadRepository()
const colaboradorRepository = new ColaboradorRepository()
const colaboracionRepository = new ColaboracionRepository()
const mensajeRepository = new MensajeRepository()

const habilidadService = new HabilidadService(habilidadRepository)
const colaboradorService = new ColaboradorService(
  colaboradorRepository,
  habilidadRepository,
  proyectoRepository,
  colaboracionRepository
)
const proyectoService = new ProyectoService(
  proyectoRepository,
  colectivoRepository,
  colaboradorRepository,
  colaboracionRepository
)
const perfilService = new PerfilService(proyectoRepository, colaboradorService)
const colectivoService = new ColectivoService(
  colectivoRepository,
  proyectoService,
  perfilService
)
const colaboracionService = new ColaboracionService(
  colaboracionRepository,
  proyectoRepository,
  colaboradorRepository
)
const mensajeService = new MensajeService(
  mensajeRepository,
  colectivoService,
  colaboradorService,
  proyectoService
)

const geoInformationSnapshot = new GeoInformationSnapshot()
const geoInformationApiService = new GeoInformationApiService(
  geoInformationSnapshot
)
const geoInformationCache = new GeoInformationCache(geoInformationApiService)

const logroRepository = new LogroRepository()
const logroService = new LogroService(logroRepository, proyectoRepository)

// Puebla todas las entidades: cada seed borra su colección y carga los datos de
// src/repositories/seeds/*.json. Van en cadena, uno después del otro, por las dependencias:
// proyectos y colaboradores necesitan las habilidades (y proyectos, los colectivos), los
// perfiles necesitan los proyectos, y las colaboraciones, proyectos y colaboradores ya guardados.
// Logros y mensajes van al final: nombran proyectos, perfiles y colaboradoras.
// No se pueden lanzar en paralelo: los resets se pisan y un rechazo sin manejar tira el proceso.
const seedAll = () => {
  const datos = {}

  return habilidadService
    .seed()
    .then((habilidades) => {
      datos.habilidades = habilidades
      return colectivoService.seed()
    })
    .then((colectivos) => {
      datos.colectivos = colectivos
      return colaboradorService.seed()
    })
    .then((colaboradores) => {
      datos.colaboradores = colaboradores
      return proyectoService.seed()
    })
    .then((proyectos) => {
      datos.proyectos = proyectos
      return perfilService.seed()
    })
    .then((perfiles) => {
      datos.perfiles = perfiles
      return colaboracionService.seed()
    })
    .then((colaboraciones) => {
      datos.colaboraciones = colaboraciones
      return logroService.seed()
    })
    .then((logros) => {
      datos.logros = logros
      return mensajeService.seed()
    })
    .then((mensajes) => {
      datos.mensajes = mensajes
      return datos
    })
}

// Las rutas solo necesitan los services; los repositorios quedan encapsulados acá.
export {
  colectivoRepository,
  proyectoRepository,
  habilidadRepository,
  colaboradorRepository,
  colaboracionRepository,
  mensajeRepository,
  habilidadService,
  colaboradorService,
  proyectoService,
  colectivoService,
  perfilService,
  colaboracionService,
  mensajeService,
  geoInformationSnapshot,
  geoInformationApiService,
  geoInformationCache,
  logroRepository,
  logroService,
  seedAll
}
