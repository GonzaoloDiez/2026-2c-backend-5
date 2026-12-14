import { TipoColectivo } from './enums/TipoColectivo.js'
import { Ubicacion } from './Ubicacion.js'
import { DomainError } from '../errors/DomainError.js'

export class Colectivo {
  constructor(nombre, descripcion, ubicacion, tipo) {
    this.id = null
    this.proyectos = []
    this.setNombre(nombre)
    this.setDescripcion(descripcion)
    this.setUbicacion(ubicacion)
    this.setTipo(tipo)
  }

  setNombre(nombre) {
    if (!nombre || nombre.trim() === '') {
      throw new DomainError('El nombre no puede estar vacío')
    }
    this.nombre = nombre
  }

  setDescripcion(descripcion) {
    if (!descripcion || descripcion.trim() === '') {
      throw new DomainError('La descripcion no puede estar vacía')
    }

    this.descripcion = descripcion
  }

  setUbicacion(ubicacion) {
    if (ubicacion === null || ubicacion === undefined) {
      this.ubicacion = null
      return
    }

    const { tipo, texto } = ubicacion

    const ubicacionNueva = new Ubicacion(tipo, texto)

    this.ubicacion = ubicacionNueva
  }

  setTipo(tipo) {
    if (!tipo || tipo === undefined) {
      throw new DomainError('El tipo no puede estar vacío')
    }

    if (!Object.values(TipoColectivo).includes(tipo)) {
      throw new DomainError(
        `Tipo de colectivo inválido: ${tipo}. Permitidos: ${Object.values(TipoColectivo).join(', ')}`
      )
    }

    this.tipo = tipo
  }

  tieneProyecto(proyectoId) {
    return this.proyectos.some((p) => String(p.id) === String(proyectoId))
  }
}
