import { DomainError } from '../errors/DomainError.js'

export class Mensaje {
  constructor({
    colectivoId,
    colaboradorId,
    proyectoId,
    perfilId,
    texto,
    fecha = new Date(),
    leido = false
  }) {
    this.id = null
    this.setColectivoId(colectivoId)
    this.setColaboradorId(colaboradorId)
    this.setProyectoId(proyectoId)
    this.setPerfilId(perfilId)
    this.setTexto(texto)
    this.fecha = fecha
    this.leido = leido
  }

  setColectivoId(colectivoId) {
    if (!colectivoId) {
      throw new DomainError('El colectivo remitente es obligatorio')
    }
    this.colectivoId = colectivoId
  }

  setColaboradorId(colaboradorId) {
    if (!colaboradorId) {
      throw new DomainError('El colaborador destinatario es obligatorio')
    }
    this.colaboradorId = colaboradorId
  }

  setProyectoId(proyectoId) {
    if (!proyectoId) {
      throw new DomainError('El proyecto asociado es obligatorio')
    }
    this.proyectoId = proyectoId
  }

  setPerfilId(perfilId) {
    if (!perfilId) {
      throw new DomainError('El perfil asociado es obligatorio')
    }
    this.perfilId = perfilId
  }

  setTexto(texto) {
    if (!texto || typeof texto !== 'string' || texto.trim() === '') {
      throw new DomainError('El texto del mensaje no puede estar vacío')
    }
    this.texto = texto.trim()
  }

  marcarComoLeido() {
    this.leido = true
  }
}
