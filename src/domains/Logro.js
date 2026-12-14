import { DomainError } from '../errors/DomainError.js'

const esUrlHttp = (valor) => {
  try {
    const { protocol } = new URL(valor)
    return protocol === 'http:' || protocol === 'https:'
  } catch {
    return false
  }
}

// Son funciones del módulo y no métodos privados: el modelo de Mongoose carga esta clase
// con loadClass y sus documentos no son instancias de Logro, así que los setters se
// ejecutan sobre el documento y no podrían llamar a un método #privado.
const validarUrl = (url, que) => {
  if (url == null) return null
  if (!esUrlHttp(url)) throw new DomainError(`El enlace ${que} debe ser una URL http(s) válida`)
  return url
}

// Avance de un proyecto en un momento dado. Cada carga es un logro nuevo: el historial no se pisa.
export class Logro {
  constructor({
    proyectoId,
    titulo,
    descripcion = '',
    porcentajeConcrecion,
    urlSistema = null,
    urlCodigoFuente = null,
    fecha = new Date()
  }) {
    if (!proyectoId) throw new DomainError('El proyecto del logro es obligatorio')
    this.proyectoId = proyectoId
    this.fecha = fecha
    this.setTitulo(titulo)
    this.setDescripcion(descripcion)
    this.setPorcentajeConcrecion(porcentajeConcrecion)
    this.setUrlSistema(urlSistema)
    this.setUrlCodigoFuente(urlCodigoFuente)
  }

  setTitulo(titulo) {
    if (typeof titulo !== 'string' || titulo.trim() === '') {
      throw new DomainError('El título del logro no puede estar vacío')
    }
    this.titulo = titulo.trim()
  }

  setDescripcion(descripcion) {
    this.descripcion = (descripcion ?? '').trim()
  }

  setPorcentajeConcrecion(porcentaje) {
    if (!Number.isInteger(porcentaje) || porcentaje < 0 || porcentaje > 100) {
      throw new DomainError('El porcentaje de concreción debe ser un entero entre 0 y 100')
    }
    this.porcentajeConcrecion = porcentaje
  }

  setUrlSistema(url) {
    this.urlSistema = validarUrl(url, 'del sistema en funcionamiento')
  }

  setUrlCodigoFuente(url) {
    this.urlCodigoFuente = validarUrl(url, 'del código fuente')
  }
}
