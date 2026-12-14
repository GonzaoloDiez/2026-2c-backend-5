import { DomainError } from '../errors/DomainError.js'

// Deriva el código a partir del título: sin tildes, en minúsculas y con "_" como separador.
const normalizarTitulo = (titulo) => {
  if (!titulo) return ''
  return titulo
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // saca tildes
    .replace(/[^a-z0-9]+/g, '_') // cambia espacios en _
    .replace(/^_+|_+$/g, '') // saca _ del principio y final
}

export class Habilidad {
  constructor({ titulo, descripcion }) {
    if (!titulo || typeof titulo !== 'string' || titulo.trim() === '') {
      throw new DomainError(
        'El campo \'titulo\' es obligatorio y no puede estar vacío.'
      )
    }
    if (
      !descripcion ||
      typeof descripcion !== 'string' ||
      descripcion.trim() === ''
    ) {
      throw new DomainError(
        'El campo \'descripcion\' es obligatorio y no puede estar vacío.'
      )
    }

    this.codigo = normalizarTitulo(titulo)
    this.titulo = titulo.trim()
    this.descripcion = descripcion.trim()
  }

  setTitulo(nuevo) {
    if (!nuevo || typeof nuevo !== 'string' || nuevo.trim() === '') {
      throw new DomainError('El título no puede estar vacío.')
    }
    this.titulo = nuevo.trim()
  }

  setDescripcion(nuevo) {
    if (!nuevo || typeof nuevo !== 'string' || nuevo.trim() === '') {
      throw new DomainError('La descripción no puede estar vacía.')
    }
    this.descripcion = nuevo.trim()
  }
}
