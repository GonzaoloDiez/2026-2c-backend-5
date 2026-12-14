import fs from 'fs'
import { Colaboracion } from '../domains/Colaboracion.js'
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError
} from '../errors/AppError.js'

const nombreVisible = (colaborador) =>
  colaborador.nombreFantasia || `${colaborador.nombre} ${colaborador.apellido}`

export class ColaboracionService {
  constructor(
    colaboracionRepository,
    proyectoRepository,
    colaboradorRepository
  ) {
    this.colaboracionRepository = colaboracionRepository
    this.proyectoRepository = proyectoRepository
    this.colaboradorRepository = colaboradorRepository
  }

  // Todas las respuestas que muestran una colaboración pasan por acá:
  // - si es anónima, no se dice quién la hizo (ni nombre ni id);
  // - el contacto solo lo ve el colectivo dueño del proyecto (conContacto).
  toDTO(colaboracion, { conContacto = false } = {}) {
    const { proyecto, colaborador } = colaboracion
    const anonima = colaboracion.esAnonima()

    return {
      id: String(colaboracion.id || colaboracion._id),
      fecha: colaboracion.fecha,
      perfilId: colaboracion.perfilId ? String(colaboracion.perfilId) : null,
      anonima,
      proyecto: proyecto && {
        id: String(proyecto.id || proyecto._id),
        titulo: proyecto.titulo,
        colectivoId: String(proyecto.colectivo)
      },
      colaborador:
        colaborador && !anonima
          ? {
              id: String(colaborador.id || colaborador._id),
              nombreFantasia: colaborador.nombreFantasia,
              nombre: colaborador.nombre,
              apellido: colaborador.apellido,
              ...(conContacto && { contacto: colaborador.contacto })
            }
          : null
    }
  }

  // GET /proyectos/:proyectoId/colaboraciones: vista pública, sin contacto.
  findByProyectoId(proyectoId) {
    return this.#getProyecto(proyectoId)
      .then(() => this.colaboracionRepository.findByProyectoId(proyectoId))
      .then((colaboraciones) =>
        colaboraciones.map((colaboracion) => this.toDTO(colaboracion))
      )
  }

  // GET /colectivos/:colectivoId/proyectos/:proyectoId/colaboraciones: la vista del colectivo
  // dueño del proyecto, con el contacto de quienes se anotaron (salvo las anónimas).
  findByProyectoDelColectivo(colectivoId, proyectoId) {
    return this.#getProyecto(proyectoId)
      .then((proyecto) => {
        if (String(proyecto.colectivo) !== String(colectivoId)) {
          throw new NotFoundError(
            `No se encontró un proyecto con el id '${proyectoId}' en el colectivo '${colectivoId}'.`
          )
        }
        return this.colaboracionRepository.findByProyectoId(proyectoId)
      })
      .then((colaboraciones) =>
        colaboraciones.map((colaboracion) =>
          this.toDTO(colaboracion, { conContacto: true })
        )
      )
  }

  // GET /colaboradores/:colaboradorId/colaboraciones: 404 si la colaboradora no existe.
  // Las anónimas no se listan: la URL ya dice de quién es el historial.
  findByColaboradorId(colaboradorId) {
    return this.#getColaborador(colaboradorId)
      .then(() => this.colaboracionRepository.findByColaboradorId(colaboradorId))
      .then((colaboraciones) =>
        colaboraciones
          .filter((colaboracion) => !colaboracion.esAnonima())
          .map((colaboracion) => this.toDTO(colaboracion))
      )
  }

  findById(id) {
    return this.colaboracionRepository.findById(id).then((colaboracion) => {
      if (!colaboracion) {
        throw new NotFoundError('Colaboracion no encontrada')
      }

      return this.toDTO(colaboracion)
    })
  }

  create(proyectoId, perfilId, colaboradorId, anonima = false) {
    return Promise.all([
      this.#getProyecto(proyectoId),
      this.#getColaborador(colaboradorId)
    ])
      .then(([proyecto, colaborador]) => {
        const perfil = proyecto.getPerfil(perfilId)
        if (!perfil) {
          throw new NotFoundError(
            `No se encontró un perfil con el id '${perfilId}' en el proyecto '${proyectoId}'.`
          )
        }

        // Si el proyecto está cerrado lanza DomainError. Si no, tiene que ser apto para ESE perfil.
        if (!proyecto.validarColaboracion(colaborador, perfilId)) {
          throw new BadRequestError(
            'El colaborador no tiene las habilidades requeridas del perfil'
          )
        }

        const colaboracion = new Colaboracion(
          proyecto,
          colaborador,
          String(perfil.id ?? perfil._id),
          new Date(),
          anonima
        )

        return this.colaboracionRepository.create({
          proyecto: colaboracion.proyecto,
          colaborador: colaboracion.colaborador,
          perfilId: colaboracion.perfilId,
          colectivo: proyecto.colectivo,
          fecha: colaboracion.fecha,
          anonima: colaboracion.anonima
        })
      })
      .then((colaboracionGuardada) => this.toDTO(colaboracionGuardada))
      .catch((error) => {
        if (error.code === 11000) {
          throw new ConflictError('El colaborador ya esta anotado en este proyecto para ese perfil')
        }
        throw error
      })
  }

  // Solo la colaboradora que se anotó puede cambiarla: si no, cualquiera podría
  // volver pública una colaboración anónima.
  update(id, { colaboradorId, ...cambios }) {
    return this.colaboracionRepository
      .findById(id)
      .then((colaboracion) => {
        if (!colaboracion) {
          throw new NotFoundError('Colaboracion no encontrada')
        }
        const autora = colaboracion.colaborador
        if (!autora || String(autora._id ?? autora.id) !== String(colaboradorId)) {
          throw new ForbiddenError(
            'Solo la colaboradora que se anotó puede modificar la colaboración'
          )
        }

        return this.colaboracionRepository.update(id, cambios)
      })
      .then((colaboracionActualizada) => {
        if (!colaboracionActualizada) {
          throw new NotFoundError('Colaboracion no encontrada')
        }

        return this.toDTO(colaboracionActualizada)
      })
  }

  delete(id) {
    return this.colaboracionRepository.delete(id).then((colaboracionBorrada) => {
      if (!colaboracionBorrada) {
        throw new NotFoundError('Colaboracion no encontrada')
      }
    })
  }

  seed() {
    return fs.promises
      .readFile(
        new URL('../repositories/seeds/colaboraciones.json', import.meta.url),
        'utf8'
      )
      .then((contenido) => {
        const colaboraciones = JSON.parse(contenido)

        return Promise.all([
          this.proyectoRepository.findAll(),
          this.colaboradorRepository.findAll()
        ]).then(([proyectos, colaboradores]) => {
          const anotaciones = colaboraciones.map((colaboracion) => {
            const proyecto = proyectos.find(
              (proyectoActual) => proyectoActual.titulo === colaboracion.proyecto
            )
            const colaborador = colaboradores.find(
              (colaboradorActual) =>
                nombreVisible(colaboradorActual) === colaboracion.colaborador
            )

            if (!proyecto || !colaborador) {
              throw new Error(
                `El seed de colaboraciones nombra un proyecto o colaborador que no existe: '${colaboracion.proyecto}' / '${colaboracion.colaborador}'.`
              )
            }

            // El perfil se nombra por su descripción (los ids los genera Mongo).
            const perfil = proyecto.perfiles.find(
              (perfilActual) => perfilActual.descripcion === colaboracion.perfil
            )
            if (!perfil) {
              throw new Error(
                `El seed de colaboraciones nombra un perfil que no existe en '${colaboracion.proyecto}': '${colaboracion.perfil}'.`
              )
            }

            return {
              proyectoId: proyecto.id,
              perfilId: perfil.id,
              colaboradorId: colaborador.id,
              anonima: colaboracion.anonima === true
            }
          })

          return this.colaboracionRepository.reset().then(() =>
            Promise.all(
              anotaciones.map((anotacion) =>
                this.create(
                  anotacion.proyectoId,
                  anotacion.perfilId,
                  anotacion.colaboradorId,
                  anotacion.anonima
                )
              )
            )
          )
        })
      })
  }

  #getProyecto(proyectoId) {
    return this.proyectoRepository.findById(proyectoId).then((proyecto) => {
      if (!proyecto) {
        throw new NotFoundError(`No se encontró un proyecto con el id '${proyectoId}'.`)
      }
      return proyecto
    })
  }

  #getColaborador(colaboradorId) {
    return this.colaboradorRepository.findById(colaboradorId).then((colaborador) => {
      if (!colaborador) {
        throw new NotFoundError(`No se encontró un colaborador con el id '${colaboradorId}'.`)
      }
      return colaborador
    })
  }
}
