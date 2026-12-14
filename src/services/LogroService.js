import fs from 'fs'
import { Logro } from '../domains/Logro.js'
import { BadRequestError, NotFoundError } from '../errors/AppError.js'

export class LogroService {
  /** @param {LogroRepository} logroRepository
      @param {ProyectoRepository} proyectoRepository */
  constructor(logroRepository, proyectoRepository) {
    this.logroRepository = logroRepository
    this.proyectoRepository = proyectoRepository
  }

  findByProyecto(proyectoId) {
    return this.#getProyecto(proyectoId)
      .then(() => this.logroRepository.findByProyectoId(proyectoId))
      .then((logros) => logros.map((l) => this.toDTO(l)))
  }

  findById(proyectoId, logroId) {
    return this.#getProyecto(proyectoId)
      .then(() => this.#getLogro(proyectoId, logroId))
      .then((logro) => this.toDTO(logro))
  }

  create(colectivoId, proyectoId, datos) {
    return this.#getProyectoEditable(colectivoId, proyectoId)
      .then(() => this.logroRepository.create(new Logro({ proyectoId, ...datos })))
      .then((logro) => this.toDTO(logro))
  }

  update(colectivoId, proyectoId, logroId, datos) {
    return this.#getProyectoEditable(colectivoId, proyectoId)
      .then(() => this.#getLogro(proyectoId, logroId))
      .then((logro) => {
        logro.setTitulo(datos.titulo)
        logro.setDescripcion(datos.descripcion)
        logro.setPorcentajeConcrecion(datos.porcentajeConcrecion)
        logro.setUrlSistema(datos.urlSistema)
        logro.setUrlCodigoFuente(datos.urlCodigoFuente)
        return this.logroRepository.save(logro)
      })
      .then((logro) => this.toDTO(logro))
  }

  patch(colectivoId, proyectoId, logroId, cambios) {
    return this.#getProyectoEditable(colectivoId, proyectoId)
      .then(() => this.#getLogro(proyectoId, logroId))
      .then((logro) => {
        if ('titulo' in cambios) logro.setTitulo(cambios.titulo)
        if ('descripcion' in cambios) logro.setDescripcion(cambios.descripcion)
        if ('porcentajeConcrecion' in cambios) logro.setPorcentajeConcrecion(cambios.porcentajeConcrecion)
        if ('urlSistema' in cambios) logro.setUrlSistema(cambios.urlSistema)
        if ('urlCodigoFuente' in cambios) logro.setUrlCodigoFuente(cambios.urlCodigoFuente)
        return this.logroRepository.save(logro)
      })
      .then((logro) => this.toDTO(logro))
  }

  delete(colectivoId, proyectoId, logroId) {
    return this.#getProyectoEditable(colectivoId, proyectoId)
      .then(() => this.#getLogro(proyectoId, logroId))
      .then(() => this.logroRepository.delete(logroId))
      .then(() => undefined)
  }

  seed() {
    // Los datos viven en src/repositories/seeds/logros.json. Cada logro nombra a su proyecto
    // por el título (los ids los genera Mongo) y trae su fecha, para que el historial tenga orden.
    return fs.promises
      .readFile(new URL('../repositories/seeds/logros.json', import.meta.url), 'utf8')
      .then((contenido) => {
        const logros = JSON.parse(contenido)

        return this.proyectoRepository.findAll().then((proyectos) => {
          // Se resuelven los proyectos antes del reset: si falta alguno, no se borra nada.
          const cargas = logros.map(({ proyecto: titulo, fecha, ...datos }) => {
            const proyecto = proyectos.find((p) => p.titulo === titulo)
            if (!proyecto) {
              throw new Error(`El seed de logros nombra un proyecto que no existe: '${titulo}'.`)
            }
            return { proyecto, datos: { ...datos, fecha: new Date(fecha) } }
          })

          return this.logroRepository.reset().then(() =>
            Promise.all(
              cargas.map(({ proyecto, datos }) =>
                this.create(String(proyecto.colectivo), proyecto.id, datos)
              )
            )
          )
        })
      })
  }

  toDTO(logro) {
    return {
      id: String(logro._id ?? logro.id),
      proyectoId: String(logro.proyectoId),
      fecha: logro.fecha,
      titulo: logro.titulo,
      descripcion: logro.descripcion,
      porcentajeConcrecion: logro.porcentajeConcrecion,
      urlSistema: logro.urlSistema,
      urlCodigoFuente: logro.urlCodigoFuente
    }
  }

  #getProyecto(proyectoId) {
    return this.proyectoRepository.findById(proyectoId).then((proyecto) => {
      if (!proyecto) throw new NotFoundError(`No se encontró un proyecto con el id '${proyectoId}'.`)
      return proyecto
    })
  }

  #getProyectoEditable(colectivoId, proyectoId) {
    return this.#getProyecto(proyectoId).then((proyecto) => {
      // El proyecto guarda a su dueño en el campo `colectivo`
      if (String(proyecto.colectivo) !== String(colectivoId)) {
        throw new NotFoundError(
          `No se encontró el proyecto '${proyectoId}' en el colectivo '${colectivoId}'.`
        )
      }
      if (proyecto.finalizado()) {
        throw new BadRequestError(`El proyecto con id '${proyectoId}' ya está finalizado.`)
      }
      return proyecto
    })
  }

  #getLogro(proyectoId, logroId) {
    return this.logroRepository.findById(logroId).then((logro) => {
      if (!logro || String(logro.proyectoId) !== String(proyectoId)) {
        throw new NotFoundError(`No se encontró el logro '${logroId}' en el proyecto '${proyectoId}'.`)
      }
      return logro
    })
  }
}
