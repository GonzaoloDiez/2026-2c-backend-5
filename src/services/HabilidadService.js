import fs from 'fs'
import { Habilidad } from '../domains/Habilidad.js'
import {
  BadRequestError,
  ConflictError,
  NotFoundError
} from '../errors/AppError.js'

export class HabilidadService {
  constructor(habilidadRepository) {
    this.habilidadRepository = habilidadRepository
  }

  toDTO(habilidad) {
    return {
      codigo: habilidad.codigo,
      titulo: habilidad.titulo,
      descripcion: habilidad.descripcion
    }
  }

  findAll() {
    return this.habilidadRepository
      .findAll()
      .then((habilidades) => habilidades.map((h) => this.toDTO(h)))
  }

  findByCodigo(codigo) {
    return this.habilidadRepository.findByCodigo(codigo).then((habilidad) => {
      if (!habilidad) {
        throw new NotFoundError(
          `No se encontró una habilidad con el código '${codigo}'.`
        )
      }
      return this.toDTO(habilidad)
    })
  }

  create(titulo, descripcion) {
    const habilidad = new Habilidad({ titulo, descripcion })

    return this.habilidadRepository
      .create(habilidad)
      .then((habilidadGuardada) => {
        return this.toDTO(habilidadGuardada)
      })
      .catch((error) => {
        // 11000 = clave duplicada en el índice unique de `codigo`.
        if (error.code === 11000) {
          throw new ConflictError(
            `Ya existe una habilidad con el código '${habilidad.codigo}'.`
          )
        }
        throw error
      })
  }

  update(codigo, titulo, descripcion) {
    return this.habilidadRepository
      .findByCodigo(codigo)
      .then((habilidad) => {
        if (!habilidad) {
          throw new NotFoundError(
            `No se encontró una habilidad con el código '${codigo}'.`
          )
        }
        if (titulo === undefined || descripcion === undefined) {
          throw new BadRequestError(
            'Para reemplazar una habilidad (PUT) se requieren \'titulo\' y \'descripcion\'.'
          )
        }

        // `habilidad` es un documento de Mongoose con los métodos del dominio (loadClass).
        habilidad.setTitulo(titulo)
        habilidad.setDescripcion(descripcion)
        return this.habilidadRepository.save(habilidad)
      })
      .then((habilidadGuardada) => {
        return this.toDTO(habilidadGuardada)
      })
  }

  patch(codigo, cambios) {
    return this.habilidadRepository
      .findByCodigo(codigo)
      .then((habilidad) => {
        if (!habilidad) {
          throw new NotFoundError(
            `No se encontró una habilidad con el código '${codigo}'.`
          )
        }

        if (cambios.titulo !== undefined) {
          habilidad.setTitulo(cambios.titulo)
        }

        if (cambios.descripcion !== undefined) {
          habilidad.setDescripcion(cambios.descripcion)
        }

        return this.habilidadRepository.save(habilidad)
      })
      .then((habilidadGuardada) => {
        return this.toDTO(habilidadGuardada)
      })
  }

  delete(codigo) {
    return this.habilidadRepository.delete(codigo).then((habilidadBorrada) => {
      if (!habilidadBorrada) {
        throw new NotFoundError(
          `No se encontró una habilidad con el código '${codigo}'.`
        )
      }
    })
  }

  seed() {
    // Los datos viven en src/repositories/seeds/habilidades.json. Se lee antes del reset:
    // si el JSON tiene un error, no se borra nada.
    return fs.promises
      .readFile(new URL('../repositories/seeds/habilidades.json', import.meta.url), 'utf8')
      .then((contenido) => {
        const habilidades = JSON.parse(contenido)

        return this.habilidadRepository.reset().then(() => {
          // Pasan por create (y por new Habilidad): el código se deriva del título.
          return Promise.all(
            habilidades.map((h) => this.create(h.titulo, h.descripcion))
          )
        })
      })
  }
}
