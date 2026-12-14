import { DomainError } from '../errors/DomainError.js'

export class Colaboracion {
  // La colaboración es siempre para un perfil del proyecto.
  constructor(proyecto, colaborador, perfilId, fecha = new Date(), anonima = false) {
    if (!perfilId) {
      throw new DomainError('La colaboración tiene que indicar el perfil al que se anota')
    }
    if (typeof anonima !== 'boolean') {
      throw new DomainError('El campo anonima debe ser booleano')
    }
    this.id = null
    this.proyecto = proyecto
    this.colaborador = colaborador
    this.fecha = fecha
    this.anonima = anonima
    this.perfilId = perfilId
  }

  esAnonima() {
    return this.anonima
  }
}
