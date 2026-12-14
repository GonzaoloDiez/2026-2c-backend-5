import fs from 'fs'
import { Colectivo } from '../domains/Colectivo.js'
import { ConflictError, NotFoundError } from '../errors/AppError.js'

export class ColectivoService {
  constructor(colectivoRepository, proyectoService, perfilService) {
    this.colectivoRepository = colectivoRepository
    this.proyectoService = proyectoService
    this.perfilService = perfilService
  }

  toDTO(colectivo) {
    return {
      id: colectivo.id || colectivo._id,
      nombre: colectivo.nombre,
      descripcion: colectivo.descripcion,
      ubicacion: colectivo.ubicacion,
      tipo: colectivo.tipo
    }
  }

  findAll() {
    return this.colectivoRepository
      .findAll()
      .then((colectivos) => colectivos.map((c) => this.toDTO(c)))
  }

  findById(id) {
    return this.colectivoRepository.findById(id).then((colectivo) => {
      if (!colectivo) {
        throw new NotFoundError(
          `No se encontró un colectivo con el id '${id}'.`
        )
      }
      return this.toDTO(colectivo)
    })
  }

  create(nombre, descripcion, ubicacion, tipo) {
    const colectivo = new Colectivo(nombre, descripcion, ubicacion, tipo)

    return this.colectivoRepository
      .create(colectivo)
      .then((colectivo) => {
        return this.toDTO(colectivo)
      })
      .catch((error) => {
        if (error.code === 11000) {
          throw new ConflictError('Ya existe un colectivo con ese nombre')
        }
        throw error
      })
  }

  update(id, nombre, descripcion, ubicacion, tipo) {
    const colectivo = new Colectivo(nombre, descripcion, ubicacion, tipo)

    return this.colectivoRepository
      .update(id, colectivo)
      .then((colectivoActualizado) => {
        if (!colectivoActualizado) {
          throw new NotFoundError(
            `No se encontró un colectivo con el id '${id}'.`
          )
        }
        return this.toDTO(colectivoActualizado)
      })
      .catch((error) => {
        // 11000 = clave duplicada en el índice unique de `nombre`.
        if (error.code === 11000) {
          throw new ConflictError('Ya existe un colectivo con ese nombre')
        }
        throw error
      })
  }

  patch(id, cambios) {
    return this.colectivoRepository
      .findById(id)
      .then((colectivo) => {
        if (!colectivo) {
          throw new NotFoundError(
            `No se encontró un colectivo con el id '${id}'.`
          )
        }

        // `colectivo` es un documento de Mongoose con los métodos del dominio (loadClass):
        // los setters validan y normalizan igual que en new Colectivo.
        if (cambios.nombre !== undefined) {
          colectivo.setNombre(cambios.nombre)
        }

        if (cambios.descripcion !== undefined) {
          colectivo.setDescripcion(cambios.descripcion)
        }

        if (cambios.ubicacion !== undefined) {
          colectivo.setUbicacion(cambios.ubicacion)
        }

        if (cambios.tipo !== undefined) {
          colectivo.setTipo(cambios.tipo)
        }

        return this.colectivoRepository.save(colectivo)
      })
      .then((colectivoGuardado) => {
        return this.toDTO(colectivoGuardado)
      })
      .catch((error) => {
        // 11000 = clave duplicada en el índice unique de `nombre`.
        if (error.code === 11000) {
          throw new ConflictError('Ya existe un colectivo con ese nombre')
        }
        throw error
      })
  }

  delete(id) {
    return this.colectivoRepository.delete(id).then((colectivoBorrado) => {
      if (!colectivoBorrado) {
        throw new NotFoundError(
          `No se encontró un colectivo con el id '${id}'.`
        )
      }
    })
  }

  seed() {
    // Los datos viven en src/repositories/seeds/colectivos.json. Se lee antes del reset:
    // si el JSON tiene un error, no se borra nada.
    return fs.promises
      .readFile(new URL('../repositories/seeds/colectivos.json', import.meta.url), 'utf8')
      .then((contenido) => {
        const colectivos = JSON.parse(contenido)

        return this.colectivoRepository.reset().then(() => {
          // Pasan por create (y por new Colectivo): se aplican las reglas del dominio.
          return Promise.all(
            colectivos.map((c) =>
              this.create(c.nombre, c.descripcion, c.ubicacion, c.tipo)
            )
          )
        })
      })
  }

  // PROYECTOS
  // El colectivo se busca con this.findById: si no existe o está dado de baja, lanza
  // NotFoundError. Los proyectos se piden a ProyectoService, que devuelve DTOs y lanza
  // NotFoundError si el proyecto no existe. El colectivoId es el ObjectId de la URL.

  getProyectos(colectivoId) {
    return this.findById(colectivoId).then(() => {
      return this.proyectoService.findByColectivoId(colectivoId)
    })
  }

  getProyectoById(colectivoId, proyectoId) {
    return this.findById(colectivoId)
      .then(() => {
        return this.proyectoService.findById(proyectoId)
      })
      .then((proyecto) => {
        // `proyecto` es el DTO: su colectivoId ya viene como texto, igual que el de la URL.
        if (proyecto.colectivoId !== colectivoId) {
          throw new NotFoundError(`Proyecto no pertenece a este colectivo`)
        }
        return proyecto
      })
  }

  crearProyecto(colectivoId, datosProyecto) {
    return this.findById(colectivoId).then(() => {
      return this.proyectoService.create({ ...datosProyecto, colectivoId })
    })
  }

  actualizarProyecto(colectivoId, proyectoId, datosProyecto) {
    // getProyectoById valida que el colectivo exista y que el proyecto sea suyo.
    return this.getProyectoById(colectivoId, proyectoId).then(() => {
      return this.proyectoService.update(proyectoId, {
        ...datosProyecto,
        colectivoId
      })
    })
  }

  finalizarProyecto(colectivoId, proyectoId) {
    return this.getProyectoById(colectivoId, proyectoId).then(() => {
      return this.proyectoService.finalizarProyecto(proyectoId)
    })
  }

  eliminarProyecto(colectivoId, proyectoId) {
    return this.getProyectoById(colectivoId, proyectoId).then(() => {
      return this.proyectoService.delete(proyectoId)
    })
  }

  // PERFILES (anidados bajo colectivo/proyecto)
  // Primero se espera a que getProyectoById confirme que el proyecto es del colectivo
  // (404 si no). Si no se esperara, su rechazo quedaría sin manejar y tiraría el proceso.

  getPerfiles(colectivoId, proyectoId) {
    return this.getProyectoById(colectivoId, proyectoId).then(() => {
      return this.perfilService.findAll(proyectoId)
    })
  }

  getPerfilById(colectivoId, proyectoId, perfilId) {
    return this.getProyectoById(colectivoId, proyectoId).then(() => {
      return this.perfilService.findById(proyectoId, perfilId)
    })
  }

  crearPerfil(colectivoId, proyectoId, datosPerfil) {
    return this.getProyectoById(colectivoId, proyectoId).then(() => {
      return this.perfilService.create(proyectoId, datosPerfil)
    })
  }

  actualizarPerfil(colectivoId, proyectoId, perfilId, datosPerfil) {
    return this.getProyectoById(colectivoId, proyectoId).then(() => {
      return this.perfilService.update(proyectoId, perfilId, datosPerfil)
    })
  }

  modificarPerfil(colectivoId, proyectoId, perfilId, cambios) {
    return this.getProyectoById(colectivoId, proyectoId).then(() => {
      return this.perfilService.patch(proyectoId, perfilId, cambios)
    })
  }

  eliminarPerfil(colectivoId, proyectoId, perfilId) {
    return this.getProyectoById(colectivoId, proyectoId).then(() => {
      return this.perfilService.delete(proyectoId, perfilId)
    })
  }
}
